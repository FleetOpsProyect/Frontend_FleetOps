import { ROLE_PRESET_ACCOUNTS, type RolePresetAccount } from '../../../shared/services/cognitoService';

export function getAvailableRolePresets(): RolePresetAccount[] {
  return ROLE_PRESET_ACCOUNTS;
}

export function findPresetByKey(key: string): RolePresetAccount | undefined {
  return ROLE_PRESET_ACCOUNTS.find((account) => account.key === key);
}
