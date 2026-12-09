import { createTheme } from '@mantine/core';
// Dark PCB green (solder mask): the main colour of buttons, links and highlights.
const brand = [
    '#e9f5ee',
    '#d3eadc',
    '#a6d4b9',
    '#76bd94',
    '#4fa874',
    '#359a60',
    '#248552',
    '#1b6b42',
    '#11492f',
    '#0a3523',
];
// Graphite: work that is under way, shown without adding another bright colour.
const slate = [
    '#f4f5f7',
    '#e7e9ed',
    '#cfd3da',
    '#b2b8c2',
    '#9199a6',
    '#737c8a',
    '#5c6573',
    '#464e5b',
    '#363c47',
    '#272c34',
];
export const theme = createTheme({
    primaryColor: 'brand',
    primaryShade: { light: 8, dark: 6 },
    colors: { brand, slate },
    defaultRadius: 'md',
    cursorType: 'pointer',
    fontFamily: 'Inter, "Segoe UI Variable", "Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif',
    headings: { fontWeight: '700' },
    components: {
        Button: { defaultProps: { radius: 'md' } },
        Card: { defaultProps: { radius: 'lg' } },
        Modal: {
            defaultProps: {
                radius: 'lg',
                overlayProps: { backgroundOpacity: 0.45, blur: 3 },
            },
        },
        Badge: { defaultProps: { radius: 'sm' } },
    },
});
