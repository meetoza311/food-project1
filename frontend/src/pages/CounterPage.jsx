import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Typography,
  Grid,
  Paper,
  Stack,
  Button,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Divider,
  Chip,
  Box,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  MenuItem,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import RemoveIcon from '@mui/icons-material/Remove';
import DeleteIcon from '@mui/icons-material/Delete';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import PrintIcon from '@mui/icons-material/Print';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import { useDispatch, useSelector } from 'react-redux';
import { useSnackbar } from 'notistack';
import api from '../api/client';
import { fetchOrders } from '../features/ordersSlice';
import { STATUS_LABELS } from '../utils/constants';
import { downloadBlob } from '../utils/downloadBlob';
import { formatOrderNumberDisplay } from '../utils/formatOrder';
import OrderReceiptSummary from '../components/OrderReceiptSummary';
import { subscribeProductStockChanged } from '../productStockBus';

function sellableProduct(p) {
  return p.is_available && Number(p.stock_quantity) > 0;
}

function cartUnitsFor(cart, productId) {
  return cart.filter((c) => c.product_id === productId).reduce((s, c) => s + c.quantity, 0);
}

function maxQtyForCartLine(allProducts, cart, productId) {
  const p = allProducts.find((x) => x.id === productId);
  if (!p) return 1;
  return Math.max(1, Number(p.stock_quantity));
}

export default function CounterPage() {
  const dispatch = useDispatch();
  const { enqueueSnackbar } = useSnackbar();
  const orders = useSelector((s) => s.orders.list);
  const [allProducts, setAllProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [cat, setCat] = useState('all');
  const [cart, setCart] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [detail, setDetail] = useState(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editOrder, setEditOrder] = useState(null);
  const [editLines, setEditLines] = useState([]);

  const reloadMenu = useCallback(() => {
    Promise.all([api.get('/api/products'), api.get('/api/categories')]).then(([p, c]) => {
      setAllProducts(p.data);
      setCategories(c.data.sort((a, b) => a.sort_order - b.sort_order));
    });
  }, []);

  useEffect(() => {
    dispatch(fetchOrders({ today_only: 1 }));
    reloadMenu();
  }, [dispatch, reloadMenu]);

  useEffect(() => {
    return subscribeProductStockChanged(() => {
      reloadMenu();
    });
  }, [reloadMenu]);

  const menuProducts = useMemo(() => allProducts.filter(sellableProduct), [allProducts]);

  const filteredProducts = useMemo(() => {
    if (cat === 'all') return menuProducts;
    return menuProducts.filter((p) => p.category_id === cat);
  }, [menuProducts, cat]);

  const editProductChoices = useMemo(() => {
    const keep = new Set(editLines.map((l) => l.product_id));
    return allProducts.filter((p) => sellableProduct(p) || keep.has(p.id));
  }, [allProducts, editLines]);

  const maxUnitsOnEditLine = (productId, lineQuantity) => {
    const p = allProducts.find((x) => x.id === productId);
    const stock = p ? Number(p.stock_quantity) : 0;
    const onOrder = editLines.filter((l) => l.product_id === productId).reduce((s, l) => s + l.quantity, 0);
    return Math.max(lineQuantity, stock + onOrder);
  };

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'all') return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  const addLine = (p) => {
    if (!sellableProduct(p)) return;
    const used = cartUnitsFor(cart, p.id);
    if (used >= Number(p.stock_quantity)) {
      enqueueSnackbar('No more stock for this item.', { variant: 'warning' });
      return;
    }
    const ex = cart.find((c) => c.product_id === p.id);
    if (ex) setCart(cart.map((c) => (c.product_id === p.id ? { ...c, quantity: c.quantity + 1 } : c)));
    else setCart([...cart, { product_id: p.id, name: p.name, price: Number(p.price), quantity: 1 }]);
  };

  const setQty = (id, q) => {
    if (q < 1) return setCart(cart.filter((c) => c.product_id !== id));
    const cap = maxQtyForCartLine(allProducts, cart, id);
    const next = Math.min(Math.max(1, q), cap);
    setCart(cart.map((c) => (c.product_id === id ? { ...c, quantity: next } : c)));
  };

  const total = cart.reduce((s, c) => s + c.price * c.quantity, 0);

  const place = async () => {
    if (!cart.length) return;
    try {
      await api.post('/api/orders', { items: cart.map((c) => ({ product_id: c.product_id, quantity: c.quantity })) });
      setCart([]);
      dispatch(fetchOrders({ today_only: 1 }));
      reloadMenu();
      enqueueSnackbar('Order placed', { variant: 'success' });
    } catch (e) {
      enqueueSnackbar(e.response?.data?.error || e.message || 'Could not place order', { variant: 'error' });
    }
  };

  const downloadInvoice = async (id, order_number) => {
    const res = await api.get(`/api/orders/${id}/invoice`, { responseType: 'blob' });
    const safe = String(formatOrderNumberDisplay(order_number)).replace(/\//g, '-');
    downloadBlob(res.data, `invoice-${safe}.pdf`);
  };

  const printInvoice = async (id) => {
    const res = await api.get(`/api/orders/${id}/invoice`, { responseType: 'blob' });
    const url = URL.createObjectURL(res.data);
    const w = window.open(url);
    if (w) w.onload = () => setTimeout(() => URL.revokeObjectURL(url), 2000);
  };

  const openEdit = async (o) => {
    reloadMenu();
    const { data } = await api.get(`/api/orders/${o.id}`);
    setEditOrder(data);
    setEditLines(
      (data.items || []).map((it) => ({
        product_id: it.product_id,
        name: it.product?.name,
        price: Number(it.price_snapshot),
        quantity: it.quantity,
      })),
    );
    setEditOpen(true);
  };

  const saveEdit = async () => {
    if (!editOrder || !editLines.length) return;
    try {
      await api.put(`/api/orders/${editOrder.id}`, {
        items: editLines.map((l) => ({ product_id: l.product_id, quantity: l.quantity })),
      });
      setEditOpen(false);
      dispatch(fetchOrders({ today_only: 1 }));
      reloadMenu();
      enqueueSnackbar('Order updated', { variant: 'success' });
    } catch (e) {
      enqueueSnackbar(e.response?.data?.error || e.message || 'Could not update order', { variant: 'error' });
    }
  };

  const todayLabel = new Date().toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <Stack spacing={3}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" flexWrap="wrap" gap={2}>
        <Box>
          <Typography variant="h4" fontWeight={800} color="secondary" sx={{ fontSize: { xs: '1.65rem', sm: '2rem' } }}>
            Order desk
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Today · {todayLabel} · Token numbers reset daily for easy tracking on bills.
          </Typography>
        </Box>
        <Stack direction="row" flexWrap="wrap" gap={1} alignItems="center">
          <Typography variant="caption" color="text.secondary">
            Filter status
          </Typography>
          {['all', 'pending', 'accepted', 'preparing', 'done'].map((st) => (
            <Chip
              key={st}
              label={st === 'all' ? 'All' : STATUS_LABELS[st]}
              color={statusFilter === st ? 'primary' : 'default'}
              onClick={() => setStatusFilter(st)}
              size="small"
            />
          ))}
        </Stack>
      </Stack>

      <Grid container spacing={2} alignItems="flex-start">
        <Grid size={{ xs: 12, lg: 7 }}>
          <Paper sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 2, transition: 'box-shadow 0.25s ease', boxShadow: { xs: 1, sm: 2 } }}>
            <Typography variant="h6" gutterBottom fontWeight={800}>
              Menu
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
              Only items that are on the menu and have stock appear here. When an item hits 0, it turns off automatically; super admin can restock and turn it back on.
            </Typography>
            <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mb: 2 }}>
              <Chip label="All" onClick={() => setCat('all')} color={cat === 'all' ? 'primary' : 'default'} />
              {categories.map((c) => (
                <Chip key={c.id} label={c.name} onClick={() => setCat(c.id)} color={cat === c.id ? 'primary' : 'default'} />
              ))}
            </Stack>
            <Grid container spacing={1.5}>
              {filteredProducts.map((p) => {
                const left = Number(p.stock_quantity) - cartUnitsFor(cart, p.id);
                return (
                  <Grid key={p.id} size={{ xs: 6, sm: 4, md: 3 }}>
                    <Paper
                      sx={{
                        p: 0,
                        overflow: 'hidden',
                        cursor: left <= 0 ? 'default' : 'pointer',
                        opacity: left <= 0 ? 0.55 : 1,
                        transition: 'transform 0.2s, box-shadow 0.2s',
                        '&:hover': left > 0 ? { transform: 'translateY(-3px)', boxShadow: 4 } : {},
                      }}
                      onClick={() => addLine(p)}
                    >
                      <Box
                        component="img"
                        src={p.image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&q=80'}
                        alt=""
                        sx={{ width: '100%', height: { xs: 88, sm: 100 }, objectFit: 'cover', display: 'block' }}
                      />
                      <Box sx={{ p: 1.25 }}>
                        <Typography fontWeight={700}>{p.name}</Typography>
                        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={0.5}>
                          <Typography variant="caption" color="text.secondary">
                            ₹{Number(p.price)}
                          </Typography>
                          <Chip
                            label={`In stock: ${left}`}
                            size="small"
                            color={left <= 0 ? 'error' : left <= 5 ? 'warning' : 'default'}
                            variant="outlined"
                            sx={{ height: 22, fontWeight: 700 }}
                          />
                        </Stack>
                      </Box>
                    </Paper>
                  </Grid>
                );
              })}
            </Grid>
            {!filteredProducts.length && (
              <Typography color="text.secondary" sx={{ py: 2 }}>
                No menu items in stock for this category.
              </Typography>
            )}
          </Paper>
        </Grid>
        <Grid size={{ xs: 12, lg: 5 }}>
          <Paper sx={{ p: { xs: 1.5, sm: 2 }, position: { lg: 'sticky' }, top: { lg: 80 }, borderRadius: 2, boxShadow: { xs: 1, sm: 2 } }}>
            <Typography variant="h6" gutterBottom fontWeight={800}>
              This order
            </Typography>
            {!cart.length && <Typography color="text.secondary">Tap menu items to add</Typography>}
            <List dense>
              {cart.map((c) => (
                <ListItem
                  key={c.product_id}
                  secondaryAction={
                    <IconButton edge="end" onClick={() => setCart(cart.filter((x) => x.product_id !== c.product_id))}>
                      <DeleteIcon />
                    </IconButton>
                  }
                >
                  <ListItemText primary={`${c.name} × ${c.quantity}`} secondary={`₹${(c.price * c.quantity).toFixed(2)}`} />
                  <IconButton size="small" onClick={() => setQty(c.product_id, c.quantity - 1)}>
                    <RemoveIcon />
                  </IconButton>
                  <IconButton size="small" onClick={() => setQty(c.product_id, c.quantity + 1)}>
                    <AddIcon />
                  </IconButton>
                </ListItem>
              ))}
            </List>
            <Divider sx={{ my: 1 }} />
            <Typography variant="h6">₹{total.toFixed(2)}</Typography>
            <Button variant="contained" color="primary" fullWidth disabled={!cart.length} onClick={place} sx={{ mt: 1 }}>
              Place order
            </Button>
          </Paper>
        </Grid>
      </Grid>

      <Paper
        sx={{
          p: { xs: 1.5, sm: 2 },
          borderRadius: 2,
          overflow: 'auto',
          maxWidth: '100%',
          WebkitOverflowScrolling: 'touch',
          boxShadow: { xs: 1, sm: 2 },
        }}
      >
        <Typography variant="h6" fontWeight={800} gutterBottom>
          Today&apos;s orders
        </Typography>
        <Table size="small" sx={{ minWidth: 520 }}>
          <TableHead>
            <TableRow sx={{ bgcolor: 'action.hover' }}>
              <TableCell width={56}>Sr</TableCell>
              <TableCell>Date</TableCell>
              <TableCell>Token</TableCell>
              <TableCell>Order #</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Total</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {filteredOrders.map((o, i) => (
              <TableRow key={o.id} hover>
                <TableCell>{i + 1}</TableCell>
                <TableCell>{o.service_date || new Date(o.created_at).toLocaleDateString()}</TableCell>
                <TableCell>
                  <Chip label={`#${o.daily_token ?? '—'}`} size="small" color="primary" variant="outlined" />
                </TableCell>
                <TableCell sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{formatOrderNumberDisplay(o.order_number)}</TableCell>
                <TableCell>
                  <Chip size="small" label={STATUS_LABELS[o.status] || o.status} />
                </TableCell>
                <TableCell align="right">₹{Number(o.total_amount).toFixed(2)}</TableCell>
                <TableCell align="right">
                  <IconButton size="small" onClick={() => setDetail(o)} color="primary">
                    <VisibilityIcon fontSize="small" />
                  </IconButton>
                  {o.status !== 'done' && (
                    <IconButton size="small" onClick={() => openEdit(o)} color="secondary">
                      <EditIcon fontSize="small" />
                    </IconButton>
                  )}
                  <IconButton size="small" onClick={() => downloadInvoice(o.id, o.order_number)}>
                    <PictureAsPdfIcon fontSize="small" />
                  </IconButton>
                  <IconButton size="small" onClick={() => printInvoice(o.id)}>
                    <PrintIcon fontSize="small" />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {!filteredOrders.length && <Typography color="text.secondary" sx={{ py: 2 }}>No orders for this filter.</Typography>}
      </Paper>

      <Dialog open={!!detail} onClose={() => setDetail(null)} maxWidth="sm" fullWidth slotProps={{ paper: { sx: { borderRadius: 3, overflow: 'hidden' } } }}>
        <DialogTitle sx={{ fontWeight: 800, pb: 0 }}>Order details</DialogTitle>
        <DialogContent dividers sx={{ p: 0 }}>
          {detail && <OrderReceiptSummary order={detail} showLineStatus />}
        </DialogContent>
        <DialogActions sx={{ px: 2, pb: 2 }}>
          <Button onClick={() => setDetail(null)} sx={{ borderRadius: 2, textTransform: 'none' }}>
            Close
          </Button>
          {detail && (
            <Button startIcon={<PictureAsPdfIcon />} onClick={() => downloadInvoice(detail.id, detail.order_number)}>
              PDF
            </Button>
          )}
        </DialogActions>
      </Dialog>

      <Dialog open={editOpen} onClose={() => setEditOpen(false)} maxWidth="sm" fullWidth slotProps={{ paper: { sx: { borderRadius: 2 } } }}>
        <DialogTitle sx={{ fontWeight: 800 }}>Edit order {formatOrderNumberDisplay(editOrder?.order_number)}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2}>
            {editLines.map((line) => (
              <Stack key={line.product_id} direction="row" alignItems="center" gap={1}>
                <TextField
                  select
                  label="Item"
                  size="small"
                  fullWidth
                  value={line.product_id}
                  onChange={(e) => {
                    const pid = Number(e.target.value);
                    const pr = allProducts.find((x) => x.id === pid);
                    setEditLines(
                      editLines.map((l) =>
                        l.product_id === line.product_id
                          ? { product_id: pid, name: pr?.name, price: Number(pr?.price || 0), quantity: 1 }
                          : l,
                      ),
                    );
                  }}
                >
                  {editProductChoices.map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      {p.name} · ₹{Number(p.price)}
                      {!sellableProduct(p) ? ' (off menu)' : ''}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  type="number"
                  size="small"
                  label="Qty"
                  sx={{ width: 88 }}
                  value={line.quantity}
                  onChange={(e) => {
                    const cap = maxUnitsOnEditLine(line.product_id, line.quantity);
                    const q = Math.min(cap, Math.max(1, Number(e.target.value) || 1));
                    setEditLines(editLines.map((l) => (l.product_id === line.product_id ? { ...l, quantity: q } : l)));
                  }}
                />
                <IconButton
                  color="error"
                  onClick={() => setEditLines(editLines.filter((l) => l.product_id !== line.product_id))}
                >
                  <DeleteIcon />
                </IconButton>
              </Stack>
            ))}
            <Button
              variant="outlined"
              onClick={() => {
                const first = menuProducts[0];
                if (first) setEditLines([...editLines, { product_id: first.id, name: first.name, price: Number(first.price), quantity: 1 }]);
              }}
              disabled={!menuProducts.length}
            >
              Add line
            </Button>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={saveEdit} disabled={!editLines.length}>
            Save changes
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
}
