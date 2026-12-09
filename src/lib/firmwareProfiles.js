export const FIRMWARE_PROFILE_LABELS = {
    FCAT: 'FCAT',
    FCAT2: 'FCAT2',
};
/** Older API records have no explicit profile, so keep them usable by their conventional name. */
export function boardFirmwareProfile(boardType) {
    if (boardType?.firmwareProfile)
        return boardType.firmwareProfile;
    return boardType?.name.trim().toUpperCase().startsWith('FCAT2') ? 'FCAT2' : 'FCAT';
}
function duration(seconds) {
    const value = seconds === '' ? 0 : Number(seconds);
    if (value === 0)
        return '0s';
    if (value % 3600 === 0)
        return `${value / 3600}h`;
    if (value % 60 === 0)
        return `${value / 60}m`;
    return `${value}s`;
}
function impactThreshold(milliG) {
    const value = milliG === '' ? 0 : Number(milliG);
    return String(value / 1000);
}
/** Mirrors build_firmware_name.ps1; sl1 is the FCAT2 signal-loss extension. */
export function buildFcat2FirmwareName(values) {
    const flags = [
        values.extendedModeOnly && 'em1',
        values.accelerometerEnabled && 'ac1',
        values.noSelfInitiation && 'ns1',
        values.disarmResetsSelfInitiation && 'dr1',
        values.useExternalSwitch && 'es1',
        values.signalLastSeenTimeoutEnabled && 'sl1',
    ].filter(Boolean);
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
