//! MegaJusto Vault — bóveda on-chain de pago por uso para datos móviles de viaje.
//!
//! Flujo:
//! 1. `initialize`: el viajero crea su bóveda (PDA ["vault", user]) y fija el tope
//!    total del viaje, el tope diario, la tesorería que cobra y la "llave de sesión"
//!    (charge_authority) autorizada a cobrar micropagos automáticos.
//! 2. `deposit`: el viajero carga lamports a la bóveda.
//! 3. `charge`: la llave de sesión (en producción: el backend del revendedor) cobra un
//!    bloque de datos consumido. El programa garantiza que NUNCA se supere el tope
//!    total ni el diario ni el saldo.
//! 4. `set_caps`: el viajero sube/baja sus topes (p.ej. "permitir seguir").
//! 5. `withdraw` / `close_vault`: el viajero retira el saldo no usado al instante.
use anchor_lang::prelude::*;
use anchor_lang::system_program;

declare_id!("CrkiEM7NE5sXBrd7yEBvHfnvUn7EJ32qgtwekDp4JxMv");

pub const VAULT_SEED: &[u8] = b"vault";
const SECONDS_PER_DAY: i64 = 86_400;

#[program]
pub mod megajusto_vault {
    use super::*;

    pub fn initialize(
        ctx: Context<Initialize>,
        cap_total: u64,
        daily_cap: u64,
        charge_authority: Pubkey,
    ) -> Result<()> {
        let v = &mut ctx.accounts.vault;
        v.user = ctx.accounts.user.key();
        v.charge_authority = charge_authority;
        v.treasury = ctx.accounts.treasury.key();
        v.cap_total = cap_total;
        v.daily_cap = daily_cap;
        v.spent_total = 0;
        v.spent_today = 0;
        v.day_index = Clock::get()?.unix_timestamp / SECONDS_PER_DAY;
        v.blocks_charged = 0;
        v.bump = ctx.bumps.vault;
        emit!(CapsUpdated { user: v.user, cap_total, daily_cap });
        Ok(())
    }

    pub fn deposit(ctx: Context<Deposit>, amount: u64) -> Result<()> {
        require!(amount > 0, VaultError::ZeroAmount);
        system_program::transfer(
            CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                system_program::Transfer {
                    from: ctx.accounts.user.to_account_info(),
                    to: ctx.accounts.vault.to_account_info(),
                },
            ),
            amount,
        )?;
        emit!(Deposited { user: ctx.accounts.user.key(), amount });
        Ok(())
    }

    pub fn set_caps(ctx: Context<UserOnly>, cap_total: u64, daily_cap: u64) -> Result<()> {
        let v = &mut ctx.accounts.vault;
        require!(cap_total >= v.spent_total, VaultError::CapBelowSpent);
        v.cap_total = cap_total;
        v.daily_cap = daily_cap;
        emit!(CapsUpdated { user: v.user, cap_total, daily_cap });
        Ok(())
    }

    pub fn set_charge_authority(ctx: Context<UserOnly>, new_authority: Pubkey) -> Result<()> {
        ctx.accounts.vault.charge_authority = new_authority;
        Ok(())
    }

    /// Cobra `blocks` bloques de datos por un total de `amount` lamports.
    pub fn charge(ctx: Context<Charge>, amount: u64, blocks: u32, mb_per_block: u32) -> Result<()> {
        require!(amount > 0 && blocks > 0, VaultError::ZeroAmount);
        let today = Clock::get()?.unix_timestamp / SECONDS_PER_DAY;
        let vault_info = ctx.accounts.vault.to_account_info();
        let rent_min = Rent::get()?.minimum_balance(vault_info.data_len());
        let available = vault_info.lamports().saturating_sub(rent_min);

        let v = &mut ctx.accounts.vault;
        if today != v.day_index {
            v.day_index = today;
            v.spent_today = 0;
        }
        let new_total = v.spent_total.checked_add(amount).ok_or(VaultError::Overflow)?;
        require!(new_total <= v.cap_total, VaultError::TotalCapReached);
        let new_today = v.spent_today.checked_add(amount).ok_or(VaultError::Overflow)?;
        require!(v.daily_cap == 0 || new_today <= v.daily_cap, VaultError::DailyCapReached);
        require!(amount <= available, VaultError::InsufficientFunds);

        v.spent_total = new_total;
        v.spent_today = new_today;
        v.blocks_charged = v.blocks_charged.checked_add(blocks as u64).ok_or(VaultError::Overflow)?;

        vault_info.sub_lamports(amount)?;
        ctx.accounts.treasury.to_account_info().add_lamports(amount)?;

        emit!(Charged {
            user: v.user,
            amount,
            blocks,
            mb_per_block,
            spent_total: v.spent_total,
            cap_total: v.cap_total,
        });
        Ok(())
    }

    pub fn withdraw(ctx: Context<UserOnly>, amount: u64) -> Result<()> {
        let vault_info = ctx.accounts.vault.to_account_info();
        let rent_min = Rent::get()?.minimum_balance(vault_info.data_len());
        let available = vault_info.lamports().saturating_sub(rent_min);
        require!(amount > 0 && amount <= available, VaultError::InsufficientFunds);
        vault_info.sub_lamports(amount)?;
        ctx.accounts.user.to_account_info().add_lamports(amount)?;
        emit!(Withdrawn { user: ctx.accounts.user.key(), amount });
        Ok(())
    }

    /// Cierra la bóveda y devuelve TODO (saldo + renta) al viajero.
    pub fn close_vault(_ctx: Context<CloseVault>) -> Result<()> {
        Ok(())
    }
}

#[account]
#[derive(InitSpace)]
pub struct Vault {
    pub user: Pubkey,
    pub charge_authority: Pubkey,
    pub treasury: Pubkey,
    pub cap_total: u64,
    pub daily_cap: u64,
    pub spent_total: u64,
    pub spent_today: u64,
    pub day_index: i64,
    pub blocks_charged: u64,
    pub bump: u8,
}

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    #[account(
        init,
        payer = user,
        space = 8 + Vault::INIT_SPACE,
        seeds = [VAULT_SEED, user.key().as_ref()],
        bump
    )]
    pub vault: Account<'info, Vault>,
    /// CHECK: cuenta que recibe los micropagos (tesorería del revendedor).
    pub treasury: UncheckedAccount<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Deposit<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    #[account(mut, seeds = [VAULT_SEED, user.key().as_ref()], bump = vault.bump, has_one = user)]
    pub vault: Account<'info, Vault>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct UserOnly<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    #[account(mut, seeds = [VAULT_SEED, user.key().as_ref()], bump = vault.bump, has_one = user)]
    pub vault: Account<'info, Vault>,
}

#[derive(Accounts)]
pub struct Charge<'info> {
    pub charge_authority: Signer<'info>,
    #[account(
        mut,
        seeds = [VAULT_SEED, vault.user.as_ref()],
        bump = vault.bump,
        has_one = charge_authority @ VaultError::Unauthorized,
        has_one = treasury
    )]
    pub vault: Account<'info, Vault>,
    /// CHECK: validada con has_one = treasury.
    #[account(mut)]
    pub treasury: UncheckedAccount<'info>,
}

#[derive(Accounts)]
pub struct CloseVault<'info> {
    #[account(mut)]
    pub user: Signer<'info>,
    #[account(mut, close = user, seeds = [VAULT_SEED, user.key().as_ref()], bump = vault.bump, has_one = user)]
    pub vault: Account<'info, Vault>,
}

#[event]
pub struct Deposited { pub user: Pubkey, pub amount: u64 }
#[event]
pub struct Withdrawn { pub user: Pubkey, pub amount: u64 }
#[event]
pub struct CapsUpdated { pub user: Pubkey, pub cap_total: u64, pub daily_cap: u64 }
#[event]
pub struct Charged {
    pub user: Pubkey,
    pub amount: u64,
    pub blocks: u32,
    pub mb_per_block: u32,
    pub spent_total: u64,
    pub cap_total: u64,
}

#[error_code]
pub enum VaultError {
    #[msg("Monto inválido")]
    ZeroAmount,
    #[msg("Se alcanzó el tope total del viaje")]
    TotalCapReached,
    #[msg("Se alcanzó el tope diario")]
    DailyCapReached,
    #[msg("Saldo insuficiente en la bóveda")]
    InsufficientFunds,
    #[msg("El tope no puede ser menor a lo ya gastado")]
    CapBelowSpent,
    #[msg("Llave de cobro no autorizada")]
    Unauthorized,
    #[msg("Desbordamiento aritmético")]
    Overflow,
}
