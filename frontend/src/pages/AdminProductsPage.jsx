import { useCallback, useEffect, useState } from 'react';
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
  IconButton,
  Switch,
  FormControlLabel,
  MenuItem,
  Box,
  Container,
  Card,
  CardContent,
  Chip,
  Checkbox,
} from '@mui/material';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import AddIcon from '@mui/icons-material/Add';
import InventoryOutlinedIcon from '@mui/icons-material/InventoryOutlined';
import { useSnackbar } from 'notistack';
import api from '../api/client';
import { subscribeProductStockChanged } from '../productStockBus';

export default function AdminProductsPage() {
  const { enqueueSnackbar } = useSnackbar();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [open, setOpen] = useState(false);
  const [edit, setEdit] = useState(null);
  const [form, setForm] = useState({ name: '', category_id: '', price: '', image_url: '', stock_quantity: '50' });
  const [restock, setRestock] = useState(null);
  const [addAmount, setAddAmount] = useState('50');
  const [restockShowOnMenu, setRestockShowOnMenu] = useState(true);

  const load = useCallback(() => {
    Promise.all([api.get('/api/products'), api.get('/api/categories')]).then(([p, c]) => {
      setProducts(p.data);
      setCategories(c.data.sort((a, b) => a.sort_order - b.sort_order));
    });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    return subscribeProductStockChanged(() => load());
  }, [load]);

  const save = async () => {
    try {
      const body = {
        name: form.name,
        category_id: Number(form.category_id),
        price: Number(form.price),
        image_url: form.image_url || null,
        stock_quantity: Math.max(0, Math.floor(Number(form.stock_quantity) || 0)),
      };
      if (edit) await api.put(`/api/products/${edit.id}`, body);
      else await api.post('/api/products', body);
      setOpen(false);
      setEdit(null);
      setForm({ name: '', category_id: '', price: '', image_url: '', stock_quantity: '50' });
      load();
      enqueueSnackbar('Product saved', { variant: 'success' });
    } catch (e) {
      enqueueSnackbar(e.response?.data?.error || e.message || 'Save failed', { variant: 'error' });
    }
  };

  const del = async (id) => {
    if (!confirm('Delete product?')) return;
    try {
      await api.delete(`/api/products/${id}`);
      load();
      enqueueSnackbar('Product removed', { variant: 'info' });
    } catch (e) {
      enqueueSnackbar(e.response?.data?.error || e.message, { variant: 'error' });
    }
  };

  const toggle = async (p) => {
    const next = !p.is_available;
    if (next && Number(p.stock_quantity) === 0) {
      enqueueSnackbar('Add stock first — cannot show on menu with 0 units.', { variant: 'warning' });
      return;
    }
    try {
      await api.patch(`/api/products/${p.id}/stock`, { is_available: next });
      load();
    } catch (e) {
      enqueueSnackbar(e.response?.data?.error || e.message, { variant: 'error' });
      load();
    }
  };

  const openRestock = (p) => {
    setRestock(p);
    setAddAmount('50');
    setRestockShowOnMenu(Number(p.stock_quantity) === 0 || !p.is_available);
  };

  const applyRestock = async () => {
    if (!restock) return;
    const n = Math.max(1, Math.floor(Number(addAmount) || 0));
    try {
      const body = { add_quantity: n };
      if (restockShowOnMenu) body.is_available = true;
      await api.patch(`/api/products/${restock.id}/stock`, body);
      setRestock(null);
      setAddAmount('50');
      load();
      enqueueSnackbar('Stock updated', { variant: 'success' });
    } catch (e) {
      enqueueSnackbar(e.response?.data?.error || e.message || 'Restock failed', { variant: 'error' });
    }
  };

  return (
    <Container maxWidth="lg" disableGutters sx={{ px: { xs: 0, sm: 2 } }}>
      <Stack spacing={2.5}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ sm: 'center' }}
          spacing={2}
        >
          <Box>
            <Typography variant="h4" fontWeight={800} color="secondary" gutterBottom sx={{ fontSize: { xs: '1.65rem', sm: '2rem' } }}>
              Products
            </Typography>
            <Typography variant="body2" color="text.secondary">
              <strong>Stock</strong> is units on hand. Orders reduce it; at 0 the item goes off the counter automatically. You can still{' '}
              <strong>hide</strong> an item while stock remains. To show again: restock if needed, then turn &quot;On menu&quot; on (or use Restock
              and tick &quot;Show on menu&quot;).
            </Typography>
          </Box>
          <Button
            variant="contained"
            size="small"
            startIcon={<AddIcon />}
            onClick={() => {
              setEdit(null);
              setForm({ name: '', category_id: categories[0]?.id || '', price: '', image_url: '', stock_quantity: '50' });
              setOpen(true);
            }}
            sx={{ alignSelf: { xs: 'stretch', sm: 'center' }, borderRadius: 2, textTransform: 'none', fontWeight: 700, px: 2 }}
          >
            Add product
          </Button>
        </Stack>

        <Card
          elevation={0}
          sx={{
            border: '1px solid',
            borderColor: 'divider',
            borderRadius: 3,
            overflow: 'auto',
            maxWidth: '100%',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          <CardContent sx={{ p: 0, '&:last-child': { pb: 0 } }}>
            <Table size="small" sx={{ minWidth: 720 }}>
              <TableHead>
                <TableRow sx={{ bgcolor: 'action.hover' }}>
                  <TableCell sx={{ fontWeight: 700 }}>Name</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Category</TableCell>
                  <TableCell sx={{ fontWeight: 700 }} width={88}>
                    Price
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700 }} width={100}>
                    Stock
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700 }} width={160}>
                    On menu
                  </TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }} width={150}>
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {products.map((p) => {
                  const sq = Number(p.stock_quantity ?? 0);
                  return (
                    <TableRow key={p.id} hover sx={{ '& td': { verticalAlign: 'middle', py: 1.25 } }}>
                      <TableCell sx={{ fontWeight: 600 }}>{p.name}</TableCell>
                      <TableCell>{p.category?.name}</TableCell>
                      <TableCell>₹{Number(p.price).toFixed(0)}</TableCell>
                      <TableCell>
                        <Stack direction="row" alignItems="center" spacing={0.75} flexWrap="wrap">
                          <Typography variant="body2" fontWeight={800} sx={{ fontVariantNumeric: 'tabular-nums' }}>
                            {sq}
                          </Typography>
                          {sq === 0 && <Chip label="Out" size="small" color="error" variant="outlined" sx={{ height: 22 }} />}
                          {sq > 0 && sq <= 10 && <Chip label="Low" size="small" color="warning" variant="outlined" sx={{ height: 22 }} />}
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <FormControlLabel
                          control={
                            <Switch
                              size="small"
                              checked={p.is_available}
                              onChange={() => toggle(p)}
                              color="success"
                              disabled={!p.is_available && sq === 0}
                            />
                          }
                          label={
                            <Typography variant="caption">
                              {p.is_available ? 'Yes' : 'Hidden'}
                              {!p.is_available && sq > 0 ? ' (has stock)' : ''}
                            </Typography>
                          }
                          sx={{ m: 0, alignItems: 'center' }}
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.5} justifyContent="flex-end" alignItems="center">
                          <IconButton size="small" color="secondary" aria-label="Restock" title="Add stock" onClick={() => openRestock(p)}>
                            <InventoryOutlinedIcon fontSize="small" />
                          </IconButton>
                          <IconButton
                            size="small"
                            color="primary"
                            aria-label="Edit"
                            onClick={() => {
                              setEdit(p);
                              setForm({
                                name: p.name,
                                category_id: p.category_id,
                                price: String(p.price),
                                image_url: p.image_url || '',
                                stock_quantity: String(p.stock_quantity ?? 50),
                              });
                              setOpen(true);
                            }}
                          >
                            <EditOutlinedIcon fontSize="small" />
                          </IconButton>
                          <IconButton size="small" color="error" aria-label="Delete" onClick={() => del(p.id)}>
                            <DeleteOutlinedIcon fontSize="small" />
                          </IconButton>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm" slotProps={{ paper: { sx: { borderRadius: 3 } } }}>
          <DialogTitle sx={{ fontWeight: 800 }}>{edit ? 'Edit product' : 'New product'}</DialogTitle>
          <DialogContent>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField label="Name" size="small" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} fullWidth />
              <TextField
                select
                label="Category"
                size="small"
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                fullWidth
                slotProps={{ select: { native: false } }}
              >
                {categories.map((c) => (
                  <MenuItem key={c.id} value={c.id}>
                    {c.name}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                label="Price"
                type="number"
                size="small"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                fullWidth
              />
              <TextField
                label="Stock quantity (units on hand)"
                type="number"
                size="small"
                value={form.stock_quantity}
                onChange={(e) => setForm({ ...form, stock_quantity: e.target.value })}
                fullWidth
                helperText="0 = new item stays off menu until you restock or enable after adding units."
              />
              <TextField
                label="Image URL"
                size="small"
                value={form.image_url}
                onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                fullWidth
                placeholder="https://…"
              />
            </Stack>
          </DialogContent>
          <DialogActions sx={{ px: 2, pb: 2, gap: 1 }}>
            <Button size="small" onClick={() => setOpen(false)} sx={{ textTransform: 'none', borderRadius: 2 }}>
              Cancel
            </Button>
            <Button size="small" variant="contained" onClick={save} sx={{ textTransform: 'none', borderRadius: 2, px: 2 }}>
              Save
            </Button>
          </DialogActions>
        </Dialog>

        <Dialog open={!!restock} onClose={() => setRestock(null)} fullWidth maxWidth="xs" slotProps={{ paper: { sx: { borderRadius: 3 } } }}>
          <DialogTitle sx={{ fontWeight: 800 }}>Restock · {restock?.name}</DialogTitle>
          <DialogContent>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
              Current stock: <strong>{Number(restock?.stock_quantity ?? 0)}</strong>. Add how many units to receive (e.g. 50 crates of soda).
            </Typography>
            <TextField
              label="Add units"
              type="number"
              size="small"
              fullWidth
              value={addAmount}
              onChange={(e) => setAddAmount(e.target.value)}
              slotProps={{ htmlInput: { min: 1 } }}
            />
            <Stack direction="row" spacing={1} sx={{ mt: 2 }} flexWrap="wrap" useFlexGap>
              {[10, 25, 50, 100].map((n) => (
                <Button key={n} size="small" variant="outlined" onClick={() => setAddAmount(String(n))} sx={{ textTransform: 'none' }}>
                  +{n}
                </Button>
              ))}
            </Stack>
            <FormControlLabel
              sx={{ mt: 2, alignItems: 'flex-start' }}
              control={
                <Checkbox checked={restockShowOnMenu} onChange={(e) => setRestockShowOnMenu(e.target.checked)} />
              }
              label={
                <Box>
                  <Typography variant="body2" fontWeight={600}>
                    Show on counter menu after this restock
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Uncheck to add stock only (e.g. keep item hidden while you prep). You need stock &gt; 0 to turn the menu on.
                  </Typography>
                </Box>
              }
            />
          </DialogContent>
          <DialogActions sx={{ px: 2, pb: 2 }}>
            <Button size="small" onClick={() => setRestock(null)} sx={{ textTransform: 'none' }}>
              Cancel
            </Button>
            <Button size="small" variant="contained" onClick={applyRestock} sx={{ textTransform: 'none' }}>
              Apply
            </Button>
          </DialogActions>
        </Dialog>
      </Stack>
    </Container>
  );
}
