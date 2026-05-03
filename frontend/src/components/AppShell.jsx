import { useState } from 'react';
import { Outlet, Link as RouterLink, useNavigate } from 'react-router-dom';
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  Stack,
  Box,
  Drawer,
  List,
  ListItemButton,
  ListItemText,
  IconButton,
  Divider,
  useMediaQuery,
  useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../features/authSlice';
import { ROLES } from '../utils/constants';
import { disconnectSocket } from '../socket/socketClient';
import { roleNamesOf } from '../utils/userRoles';

export default function AppShell() {
  const theme = useTheme();
  const compactNav = useMediaQuery(theme.breakpoints.down('lg'));
  const [navOpen, setNavOpen] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((s) => s.auth.user);
  const roles = roleNamesOf(user);
  const pending = useSelector((s) => s.orders.pendingCount);

  const signOut = () => {
    setNavOpen(false);
    disconnectSocket();
    dispatch(logout());
    navigate('/login');
  };

  const isSuper = roles.includes(ROLES.SUPER_ADMIN);
  const isCounter = roles.includes(ROLES.COUNTER_ADMIN);
  const isKitchen = roles.includes(ROLES.KITCHEN_ADMIN);
  const kitchenLabel = isKitchen && pending > 0 ? `Kitchen (${pending})` : 'Kitchen';

  const closeNav = () => setNavOpen(false);

  const drawer = (
    <Box sx={{ width: 280, pt: 1 }} role="navigation" aria-label="Main">
      <Toolbar sx={{ justifyContent: 'space-between', minHeight: 48 }}>
        <Typography variant="subtitle2" fontWeight={800} color="secondary">
          Menu
        </Typography>
        <IconButton edge="end" aria-label="Close menu" onClick={closeNav} size="small">
          <CloseIcon />
        </IconButton>
      </Toolbar>
      <Divider />
      <List dense disablePadding sx={{ py: 1 }}>
        <ListItemButton component={RouterLink} to="/" onClick={closeNav}>
          <ListItemText primary="Home" slotProps={{ primary: { sx: { fontWeight: 600 } } }} />
        </ListItemButton>
        {isSuper && (
          <>
            <ListItemButton component={RouterLink} to="/dashboard" onClick={closeNav}>
              <ListItemText primary="Dashboard" slotProps={{ primary: { sx: { fontWeight: 600 } } }} />
            </ListItemButton>
            <ListItemButton component={RouterLink} to="/admin/orders" onClick={closeNav}>
              <ListItemText primary="All orders" slotProps={{ primary: { sx: { fontWeight: 600 } } }} />
            </ListItemButton>
            <ListItemButton component={RouterLink} to="/admin/users" onClick={closeNav}>
              <ListItemText primary="Users" slotProps={{ primary: { sx: { fontWeight: 600 } } }} />
            </ListItemButton>
            <ListItemButton component={RouterLink} to="/admin/products" onClick={closeNav}>
              <ListItemText primary="Products" slotProps={{ primary: { sx: { fontWeight: 600 } } }} />
            </ListItemButton>
          </>
        )}
        {(isSuper || isCounter) && (
          <ListItemButton component={RouterLink} to="/counter" onClick={closeNav} sx={{ bgcolor: 'rgba(255,107,53,0.08)' }}>
            <ListItemText primary="Order desk" slotProps={{ primary: { sx: { fontWeight: 800, color: 'primary.main' } } }} />
          </ListItemButton>
        )}
        {(isSuper || isKitchen) && (
          <ListItemButton component={RouterLink} to="/kitchen" onClick={closeNav}>
            <ListItemText
              primary={kitchenLabel}
              slotProps={{ primary: { sx: { fontWeight: 700 } } }}
              secondary={isKitchen && pending > 0 ? 'Pending orders' : undefined}
            />
          </ListItemButton>
        )}
      </List>
      <Divider sx={{ my: 1 }} />
      <List dense>
        <ListItemButton onClick={signOut}>
          <ListItemText primary="Sign out" slotProps={{ primary: { sx: { fontWeight: 600, color: 'text.secondary' } } }} />
        </ListItemButton>
      </List>
    </Box>
  );

  return (
    <Box className="amba-app-root" sx={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', overflowX: 'hidden' }}>
      <AppBar
        position="sticky"
        color="inherit"
        elevation={0}
        sx={{
          borderBottom: '3px solid',
          borderColor: 'primary.main',
          background: 'linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(252,250,255,0.98) 100%)',
          backdropFilter: 'blur(12px)',
          boxShadow: '0 4px 24px rgba(46, 41, 78, 0.06)',
        }}
      >
        <Toolbar
          sx={{
            flexWrap: 'wrap',
            gap: { xs: 0.5, sm: 1 },
            py: { xs: 1, sm: 1.25 },
            minHeight: { xs: 56, sm: 64 },
            alignItems: 'center',
          }}
        >
          {compactNav && (
            <IconButton edge="start" color="inherit" aria-label="Open menu" onClick={() => setNavOpen(true)} sx={{ mr: 0.5 }}>
              <MenuIcon />
            </IconButton>
          )}
          <Typography
            variant="h6"
            component={RouterLink}
            to="/"
            sx={{
              fontWeight: 800,
              textDecoration: 'none',
              color: 'secondary.main',
              mr: { xs: 0, sm: 2 },
              flexShrink: 0,
              maxWidth: compactNav ? 160 : 280,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              fontSize: { xs: '1rem', sm: '1.15rem' },
            }}
          >
            Amba Refreshment
          </Typography>

          {!compactNav && (
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', flex: 1, alignItems: 'center' }}>
              <Button component={RouterLink} to="/" color="inherit" size="small" sx={{ borderRadius: 2, textTransform: 'none' }}>
                Home
              </Button>
              {isSuper && (
                <>
                  <Button
                    component={RouterLink}
                    to="/dashboard"
                    variant="outlined"
                    color="secondary"
                    size="small"
                    sx={{ borderRadius: 2, textTransform: 'none' }}
                  >
                    Dashboard
                  </Button>
                  <Button
                    component={RouterLink}
                    to="/admin/orders"
                    variant="outlined"
                    color="secondary"
                    size="small"
                    sx={{ borderRadius: 2, textTransform: 'none' }}
                  >
                    All orders
                  </Button>
                  <Button component={RouterLink} to="/admin/users" size="small" sx={{ borderRadius: 2, textTransform: 'none' }}>
                    Users
                  </Button>
                  <Button component={RouterLink} to="/admin/products" size="small" sx={{ borderRadius: 2, textTransform: 'none' }}>
                    Products
                  </Button>
                </>
              )}
              {(isSuper || isCounter) && (
                <Button
                  component={RouterLink}
                  to="/counter"
                  variant="contained"
                  color="primary"
                  size="small"
                  sx={{ borderRadius: 2, textTransform: 'none' }}
                >
                  Order desk
                </Button>
              )}
              {(isSuper || isKitchen) && (
                <Button
                  component={RouterLink}
                  to="/kitchen"
                  variant="outlined"
                  color="secondary"
                  size="small"
                  sx={{
                    borderRadius: 2,
                    textTransform: 'none',
                    position: 'relative',
                    ...(isKitchen && pending > 0
                      ? {
                          '&::after': {
                            content: '""',
                            position: 'absolute',
                            top: 6,
                            right: 6,
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            bgcolor: 'error.main',
                          },
                        }
                      : {}),
                  }}
                >
                  {kitchenLabel}
                </Button>
              )}
            </Stack>
          )}

          {!compactNav && (
            <Button onClick={signOut} color="inherit" size="small" sx={{ borderRadius: 2, textTransform: 'none', ml: 'auto' }}>
              Sign out
            </Button>
          )}
          {compactNav && (
            <Button onClick={signOut} color="inherit" size="small" sx={{ borderRadius: 2, textTransform: 'none', ml: 'auto' }}>
              Out
            </Button>
          )}
        </Toolbar>
      </AppBar>

      <Drawer anchor="left" open={navOpen} onClose={closeNav} ModalProps={{ keepMounted: true }}>
        {drawer}
      </Drawer>

      <Box
        component="main"
        className="amba-app-main"
        sx={{
          flex: 1,
          width: '100%',
          maxWidth: '100vw',
          p: { xs: 1.5, sm: 2.5, md: 3 },
          pb: { xs: 4, md: 5 },
        }}
      >
        <Outlet />
      </Box>
    </Box>
  );
}
