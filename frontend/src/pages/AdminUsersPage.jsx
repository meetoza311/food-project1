import { useEffect, useState } from 'react';
import {
  Typography,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  Stack,
  Box,
  Container,
  Card,
  CardContent,
  Chip,
  IconButton,
  Alert,
  Autocomplete,
} from '@mui/material';
import EditIcon from '@mui/icons-material/Edit';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import { useSelector } from 'react-redux';
import api from '../api/client';
import { ROLE_LABELS } from '../utils/constants';

function roleChipLabel(name) {
  return ROLE_LABELS[name] || name;
}

export default function AdminUsersPage() {
  const currentUser = useSelector((s) => s.auth.user);
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [open, setOpen] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [form, setForm] = useState({ email: '', password: '', full_name: '', selectedRoles: [] });
  const [error, setError] = useState(null);

  const load = () => {
    Promise.all([api.get('/api/users'), api.get('/api/roles')])
      .then(([u, r]) => {
        setUsers(u.data);
        setRoles(r.data.sort((a, b) => a.id - b.id));
      })
      .catch((e) => setError(e.response?.data?.error || e.message));
  };

  useEffect(() => {
    load();
  }, []);

  const openCreate = () => {
    setEditUser(null);
    setForm({ email: '', password: '', full_name: '', selectedRoles: roles.slice(0, 1) });
    setError(null);
    setOpen(true);
  };

  const openEdit = (u) => {
    setEditUser(u);
    const sr = (u.roles || []).length ? u.roles : u.role ? [u.role] : [];
    setForm({
      email: u.email,
      password: '',
      full_name: u.full_name,
      selectedRoles: roles.filter((r) => sr.some((x) => r.id === x.id || r.name === x.name)),
    });
    setError(null);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    setEditUser(null);
    setError(null);
  };

  const save = async () => {
    setError(null);
    const role_ids = form.selectedRoles.map((r) => r.id);
    if (!role_ids.length) {
      setError('Select at least one role');
      return;
    }
    try {
      if (editUser) {
        const body = {
          email: form.email.trim(),
          full_name: form.full_name.trim(),
          role_ids,
        };
        if (form.password) body.password = form.password;
        await api.put(`/api/users/${editUser.id}`, body);
      } else {
        await api.post('/api/users', {
          email: form.email.trim(),
          password: form.password,
          full_name: form.full_name.trim(),
          role_ids,
        });
      }
      close();
      load();
    } catch (e) {
      setError(e.response?.data?.error || e.response?.data?.details?.join?.(' ') || e.message);
    }
  };

  const remove = async (u) => {
    if (u.id === currentUser?.id) return;
    if (!window.confirm(`Remove user ${u.email}?`)) return;
    setError(null);
    try {
      await api.delete(`/api/users/${u.id}`);
      load();
    } catch (e) {
      setError(e.response?.data?.error || e.message);
    }
  };

  const canSave = editUser
    ? form.email && form.full_name && form.selectedRoles.length
    : form.email && form.password && form.full_name && form.selectedRoles.length;

  return (
    <Container maxWidth="lg" disableGutters sx={{ px: { xs: 0, sm: 2 } }}>
      <Stack spacing={3}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
          <Box>
            <Typography variant="h4" fontWeight={800} color="secondary" gutterBottom sx={{ fontSize: { xs: '1.65rem', sm: '2rem' } }}>
              Users & roles
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Assign one or more roles (e.g. counter + kitchen). Super admin accounts cannot be deleted.
            </Typography>
          </Box>
          <Button variant="contained" size="large" onClick={openCreate} sx={{ width: { xs: '100%', sm: 'auto' }, borderRadius: 2 }}>
            Add user
          </Button>
        </Stack>

        {error && !open && (
          <Alert severity="error" onClose={() => setError(null)}>
            {error}
          </Alert>
        )}

        <Card
          elevation={0}
          sx={{
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 2,
            overflow: 'auto',
            maxWidth: '100%',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
            <Table size="medium" sx={{ minWidth: 560 }}>
              <TableHead>
                <TableRow sx={{ bgcolor: 'action.hover' }}>
                  <TableCell>Name</TableCell>
                  <TableCell>Email</TableCell>
                  <TableCell>Roles</TableCell>
                  <TableCell align="right" width={120}>
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.map((u) => {
                  const rlist = (u.roles || []).length ? u.roles : u.role ? [u.role] : [];
                  return (
                    <TableRow key={u.id} hover>
                      <TableCell sx={{ fontWeight: 600 }}>{u.full_name}</TableCell>
                      <TableCell>{u.email}</TableCell>
                      <TableCell>
                        <Stack direction="row" flexWrap="wrap" gap={0.5}>
                          {rlist.map((r) => (
                            <Chip key={r.id || r.name} size="small" label={roleChipLabel(r.name)} color="primary" variant="outlined" />
                          ))}
                        </Stack>
                      </TableCell>
                      <TableCell align="right">
                        <IconButton aria-label="Edit" onClick={() => openEdit(u)} size="small" color="primary">
                          <EditIcon fontSize="small" />
                        </IconButton>
                        <IconButton
                          aria-label="Delete"
                          onClick={() => remove(u)}
                          size="small"
                          color="error"
                          disabled={u.id === currentUser?.id || rlist.some((r) => r.name === 'SUPER_ADMIN')}
                        >
                          <DeleteOutlinedIcon fontSize="small" />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Dialog open={open} onClose={close} fullWidth maxWidth="sm" slotProps={{ paper: { sx: { borderRadius: 2 } } }}>
          <DialogTitle>{editUser ? 'Edit user' : 'New user'}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              {error && <Alert severity="error">{error}</Alert>}
              <TextField
                label="Full name"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                fullWidth
                required
              />
              <TextField
                label="Email"
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                fullWidth
                required
              />
              <TextField
                label={editUser ? 'New password (optional)' : 'Password'}
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                fullWidth
                required={!editUser}
                autoComplete="new-password"
              />
              <Autocomplete
                multiple
                options={roles}
                getOptionLabel={(o) => roleChipLabel(o.name)}
                value={form.selectedRoles}
                onChange={(_, v) => setForm({ ...form, selectedRoles: v })}
                renderInput={(params) => <TextField {...params} label="Roles" placeholder="Select one or more" />}
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2 }}>
            <Button onClick={close}>Cancel</Button>
            <Button variant="contained" onClick={save} disabled={!canSave}>
              {editUser ? 'Save changes' : 'Create user'}
            </Button>
          </DialogActions>
        </Dialog>
      </Stack>
    </Container>
  );
}
