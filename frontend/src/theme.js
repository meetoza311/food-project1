import { createTheme } from '@mui/material/styles';

export const appTheme = createTheme({
  palette: {
    mode: 'light',
    primary: { main: '#FF6B35', light: '#FF8F66', dark: '#E85A2B', contrastText: '#fff' },
    secondary: { main: '#2E294E', light: '#4A4470', dark: '#1F1B38', contrastText: '#fff' },
    success: { main: '#1B998B', light: '#4ECDC4', dark: '#158A7E' },
    warning: { main: '#ED6C02', light: '#FFB347' },
    error: { main: '#D32F2F' },
    background: {
      default: '#F4F2FA',
      paper: '#FFFFFF',
    },
    divider: 'rgba(46, 41, 78, 0.12)',
    text: {
      primary: '#1a1530',
      secondary: 'rgba(26, 21, 48, 0.68)',
    },
  },
  typography: {
    fontFamily: '"DM Sans", "Segoe UI", system-ui, sans-serif',
    h4: { fontWeight: 800, letterSpacing: '-0.02em' },
    h5: { fontWeight: 800, letterSpacing: '-0.01em' },
    h6: { fontWeight: 700 },
    button: { textTransform: 'none', fontWeight: 600, letterSpacing: '0.01em' },
  },
  shape: { borderRadius: 12 },
  breakpoints: {
    values: {
      xs: 0,
      sm: 600,
      md: 900,
      lg: 1200,
      xl: 1536,
    },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        html: {
          scrollBehavior: 'smooth',
        },
        body: {
          WebkitFontSmoothing: 'antialiased',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          backgroundImage: 'none',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          transition: 'transform 0.2s ease, box-shadow 0.2s ease, background-color 0.2s ease',
        },
        contained: {
          boxShadow: '0 2px 8px rgba(255, 107, 53, 0.28)',
          '&:hover': {
            boxShadow: '0 4px 14px rgba(255, 107, 53, 0.36)',
          },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          transition: 'transform 0.2s ease, background-color 0.2s ease',
        },
      },
    },
    MuiAppBar: {
      styleOverrides: {
        root: {
          transition: 'box-shadow 0.25s ease, border-color 0.25s ease',
        },
      },
    },
  },
});
