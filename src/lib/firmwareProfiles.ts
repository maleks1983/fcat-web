import type { BoardType, FirmwareProfile } from '../api/types';

export const FIRMWARE_PROFILE_LABELS: Record<FirmwareProfile, string> = {
  FCAT: 'FCAT',
  FCAT2: 'FCAT2',
};

/** Older API records have no explicit profile, so keep them usable by their conventional name. */
export function boardFirmwareProfile(boardType: BoardType | null | undefined): FirmwareProfile {
  if (boardType?.firmwareProfile) return boardType.firmwareProfile;
  return boardType?.name.trim().toUpperCase().startsWith('FCAT2') ? 'FCAT2' : 'FCAT';
}

type Fcat2NameValues = {
  extendedModeOnly: boolean;
  accelerometerEnabled: boolean;
  noSelfInitiation: boolean;
  disarmResetsSelfInitiation: boolean;
  useExternalSwitch: boolean;
  signalLastSeenTimeoutEnabled: boolean;
  impactActivationThresholdMilliG: number | '';
  powerButtonHoldTimeSeconds: number | '';
  safetyTimerSeconds: number | '';
  activatorSelfInitiationTimerSeconds: number | '';
  activationDelaySeconds: number | '';
  preArmMinDurationSeconds: number | '';
};

function duration(seconds: number | ''): string {
  const value = seconds === '' ? 0 : Number(seconds);
  if (value === 0) return '0s';
  if (value % 3600 === 0) return `${value / 3600}h`;
  if (value % 60 === 0) return `${value / 60}m`;
  return `${value}s`;
}

function impactThreshold(milliG: number | ''): string {
  const value = milliG === '' ? 0 : Number(milliG);
  return String(value / 1000);
}

/** Mirrors build_firmware_name.ps1; sl1 is the FCAT2 signal-loss extension. */
export function buildFcat2FirmwareName(values: Fcat2NameValues): string {
  const flags = [
    values.extendedModeOnly && 'em1',
    values.accelerometerEnabled && 'ac1',
    values.noSelfInitiation && 'ns1',
    values.disarmResetsSelfInitiation && 'dr1',
    values.useExternalSwitch && 'es1',
    values.signalLastSeenTimeoutEnabled && 'sl1',
  ].filter(Boolean) as string[];

  const parameters = [
    ...flags,
    `it${impactThreshold(values.impactActivationThresholdMilliG)}`,
    `pb${duration(values.powerButtonHoldTimeSeconds)}`,
    `st${duration(values.safetyTimerSeconds)}`,
    `si${duration(values.activatorSelfInitiationTimerSeconds)}`,
    `ad${duration(values.activationDelaySeconds)}`,
    `pa${duration(values.preArmMinDurationSeconds)}`,
  ];
  return `fcat2_${parameters.join('-')}`;
}
