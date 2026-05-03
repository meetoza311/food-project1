import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useLocation } from 'react-router-dom';
import { Paper, TextField, Button, Typography, Stack, Alert, Box } from '@mui/material';
import { loginUser } from '../features/authSlice';

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { loading, error } = useSelector((s) => s.auth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const afterLogin = () => {
    const dest = location.state?.from;
    if (dest) return navigate(dest, { replace: true });
    navigate('/', { replace: true });
  };

  const submit = async (e) => {
    e.preventDefault();
    const res = await dispatch(loginUser({ email, password }));
    if (loginUser.fulfilled.match(res)) afterLogin();
  };

  return (
    <Box
      className="amba-login-shell"
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: { xs: 1.5, sm: 2 },
      }}
    >
      <Paper
        component="form"
        onSubmit={submit}
        elevation={0}
        className="amba-card-rise"
        sx={{
          p: { xs: 2.5, sm: 4 },
          maxWidth: 420,
          width: '100%',
          borderRadius: 3,
          border: '1px solid',
          borderColor: 'rgba(255,255,255,0.35)',
          boxShadow: '0 20px 50px rgba(26, 10, 46, 0.35)',
          background: 'linear-gradient(180deg, rgba(255,255,255,0.98) 0%, rgba(252,250,255,0.98) 100%)',
        }}
      >
        <Typography variant="h5" fontWeight={800} gutterBottom color="secondary" sx={{ fontSize: { xs: '1.35rem', sm: '1.5rem' } }}>
          Amba Refreshment
        </Typography>
        <Typography color="text.secondary" sx={{ mb: 2 }}>
          Sign in with your staff account
        </Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack spacing={2}>
          <TextField label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required fullWidth autoComplete="username" />
          <TextField label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required fullWidth autoComplete="current-password" />
          <Button type="submit" variant="contained" size="large" disabled={loading} fullWidth>
            {loading ? 'Signing in…' : 'Sign in'}
          </Button>
        </Stack>
        <Typography variant="caption" display="block" sx={{ mt: 2 }} color="text.secondary">
          Demo accounts (password Admin@123): admin@amba.local, counter@amba.local, kitchen@amba.local, staff@amba.local
        </Typography>
      </Paper>
    </Box>
  );
}
