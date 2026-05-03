import { useEffect, useMemo, useState } from 'react';
import {
  Typography,
  Grid,
  Paper,
  Stack,
  Button,
  Drawer,
  List,
  ListItem,
  ListItemText,
  Switch,
  Divider,
  Box,
  Chip,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  IconButton,
} from '@mui/material';
import InventoryIcon from '@mui/icons-material/Inventory';
import VolumeUpIcon from '@mui/icons-material/VolumeUp';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import RestaurantIcon from '@mui/icons-material/Restaurant';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { useDispatch, useSelector } from 'react-redux';
import { useSnackbar } from 'notistack';
import api from '../api/client';
import { fetchOrders } from '../features/ordersSlice';
import { STATUS_LABELS } from '../utils/constants';
import { formatOrderNumberDisplay } from '../utils/formatOrder';
import { warmKitchenVoices, speakKitchenOrder, kitchenSpeechSupported } from '../utils/kitchenSpeech';
import { subscribeProductStockChanged } from '../productStockBus';

const STATUSES = ['pending', 'accepted', 'preparing', 'done'];
const LINE = [
  { value: 'pending', label: 'Pending', icon: HourglassEmptyIcon },
  { value: 'preparing', label: 'Preparing', icon: RestaurantIcon },
  { value: 'done', label: 'Done', icon: CheckCircleIcon },
];

/** Token + date: same outer box (outlined vs filled differ unless both use a 1px border). */
const metaChipSx = {
  height: 36,
  minHeight: 36,
  maxHeight: 36,
  boxSizing: 'border-box',
  borderStyle: 'solid',
  borderWidth: 1,
  '& .MuiChip-label': {
    px: 1.5,
    py: 0,
    lineHeight: 1.2,
    display: 'inline-flex',
    alignItems: 'center',
    minHeight: 0,
  },
};

function isFresh(order) {
  const t = new Date(order.created_at || order.createdAt).getTime();
  return Date.now() - t < 40000 && order.status === 'pending';
}

function orderCardSx(order) {
  const fresh = isFresh(order);
  const base = {
    p: 0,
    borderRadius: 3,
    overflow: 'hidden',
    transition: 'box-shadow 0.25s ease, border-color 0.25s ease, background 0.25s ease',
  };

  if (order.status === 'done') {
    return { ...base, border: '1px solid', borderColor: 'divider', opacity: 0.85 };
  }
  if (order.status === 'accepted') {
    return {
      ...base,
      border: '2px solid',
      borderColor: 'success.main',
      boxShadow: '0 4px 20px rgba(27, 153, 139, 0.18)',
      bgcolor: 'rgba(27, 153, 139, 0.06)',
    };
  }
  if (order.status === 'preparing') {
    return {
      ...base,
      border: '2px solid',
      borderColor: 'warning.main',
      boxShadow: '0 4px 18px rgba(237, 108, 2, 0.15)',
      bgcolor: 'rgba(255, 152, 0, 0.06)',
    };
  }
  if (fresh) {
    return {
      ...base,
      border: '2px solid',
      borderColor: 'primary.main',
      boxShadow: '0 0 0 4px rgba(255,107,53,0.2), 0 8px 24px rgba(255,107,53,0.12)',
      animation: 'kitchenPulse 2.4s ease-in-out infinite',
      '@keyframes kitchenPulse': {
        '0%, 100%': { boxShadow: '0 0 0 4px rgba(255,107,53,0.2), 0 8px 24px rgba(255,107,53,0.1)' },
        '50%': { boxShadow: '0 0 0 8px rgba(255,107,53,0.08), 0 12px 28px rgba(255,107,53,0.15)' },
      },
    };
  }
  return {
    ...base,
    border: '1px solid',
    borderColor: 'divider',
    boxShadow: 1,
  };
}

export default function KitchenPage() {
  const dispatch = useDispatch();
  const { enqueueSnackbar } = useSnackbar();
  const orders = useSelector((s) => s.orders.list);
  const [stockOpen, setStockOpen] = useState(false);
  const [products, setProducts] = useState([]);

  useEffect(() => {
    dispatch(fetchOrders({}));
  }, [dispatch]);

  useEffect(() => {
    return warmKitchenVoices();
  }, []);

  useEffect(() => {
    if (stockOpen) api.get('/api/products').then(({ data }) => setProducts(data));
  }, [stockOpen]);

  useEffect(() => {
    return subscribeProductStockChanged(() => {
      if (stockOpen) api.get('/api/products').then(({ data }) => setProducts(data));
    });
  }, [stockOpen]);

  const active = useMemo(() => orders.filter((o) => o.status !== 'done'), [orders]);

  const setStatus = async (id, status) => {
    await api.patch(`/api/orders/${id}/status`, { status });
    dispatch(fetchOrders({}));
  };

  const setLine = async (orderId, itemId, line_status) => {
    await api.patch(`/api/orders/${orderId}/items/${itemId}/line-status`, { line_status });
    dispatch(fetchOrders({}));
  };

  const toggleStock = async (p) => {
    const next = !p.is_available;
    if (next && Number(p.stock_quantity) === 0) {
      enqueueSnackbar('Restock this item before putting it back on the menu.', { variant: 'warning' });
      return;
    }
    try {
      await api.patch(`/api/products/${p.id}/stock`, { is_available: next });
      setProducts(products.map((x) => (x.id === p.id ? { ...x, is_available: next } : x)));
    } catch (e) {
      enqueueSnackbar(e.response?.data?.error || e.message, { variant: 'error' });
    }
  };

  return (
    <Box>
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { sm: 'flex-start' },
          justifyContent: 'space-between',
          gap: 2,
          mb: 2,
        }}
      >
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography variant="h4" fontWeight={800} color="secondary" component="h1" sx={{ fontSize: { xs: '1.65rem', sm: '2rem' } }}>
            Kitchen
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, maxWidth: 640, lineHeight: 1.5 }}>
            Lines: item left, status right. Card colours — green = accepted, orange = preparing, pulsing ring = brand-new. Use the speaker on
            each card to hear that order&apos;s token. Stock changes notify the order desk and super admin.
          </Typography>
        </Box>
        <Button
          startIcon={<InventoryIcon />}
          variant="outlined"
          size="small"
          onClick={() => setStockOpen(true)}
          sx={{
            flexShrink: 0,
            alignSelf: { xs: 'stretch', sm: 'flex-start' },
            borderRadius: 2,
            textTransform: 'none',
            fontWeight: 700,
            height: 36,
            px: 2,
          }}
        >
          Stock
        </Button>
      </Box>

      <Grid container spacing={2}>
        {active.map((o) => (
          <Grid key={o.id} size={{ xs: 12, md: 6 }}>
            <Paper sx={orderCardSx(o)}>
              <Box
                sx={{
                  px: 2,
                  pt: 2,
                  pb: 1.5,
                  display: 'flex',
                  flexDirection: { xs: 'column', sm: 'row' },
                  alignItems: { sm: 'flex-start' },
                  justifyContent: 'space-between',
                  gap: 1.5,
                  borderBottom: '1px solid',
                  borderColor: 'divider',
                  bgcolor: o.status === 'accepted' ? 'rgba(27,153,139,0.04)' : o.status === 'preparing' ? 'rgba(255,152,0,0.04)' : 'action.hover',
                }}
              >
                <Box sx={{ flex: 1, minWidth: 0, pr: { sm: 1 } }}>
                  <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{ mb: 0.5 }}>
                    <Typography variant="h6" fontWeight={800} sx={{ fontVariantNumeric: 'tabular-nums', lineHeight: 1.2 }}>
                      {formatOrderNumberDisplay(o.order_number)}
                    </Typography>
                    {isFresh(o) && <Chip label="NEW" color="primary" size="small" sx={{ fontWeight: 700, height: 28 }} />}
                  </Stack>
                  <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.5 }}>
                    {new Date(o.created_at || o.createdAt).toLocaleString(undefined, {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                    })}
                    <Typography component="span" variant="body2" color="primary.main" fontWeight={700} sx={{ ml: 1 }}>
                      · {STATUS_LABELS[o.status]}
                    </Typography>
                  </Typography>
                </Box>
                <Stack
                  direction="row"
                  spacing={1}
                  alignItems="center"
                  justifyContent={{ xs: 'flex-start', sm: 'flex-end' }}
                  sx={{ flexShrink: 0, width: { xs: '100%', sm: 'auto' } }}
                >
                  <Chip
                    label={`Token #${o.daily_token ?? '—'}`}
                    color="primary"
                    variant="filled"
                    sx={{
                      ...metaChipSx,
                      fontWeight: 800,
                      borderColor: 'primary.dark',
                    }}
                  />
                  <Chip
                    label={o.service_date || '—'}
                    variant="outlined"
                    color="default"
                    sx={{
                      ...metaChipSx,
                      fontWeight: 600,
                      borderColor: 'divider',
                      bgcolor: 'background.paper',
                    }}
                  />
                  <Tooltip title="Speak this order only: “Token number …” (slow, clearest voice)">
                    <span>
                      <IconButton
                        size="small"
                        color="secondary"
                        aria-label={`Speak token ${o.daily_token ?? ''}`}
                        disabled={o.daily_token == null || o.daily_token === '' || Number.isNaN(Number(o.daily_token))}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!kitchenSpeechSupported()) {
                            enqueueSnackbar('Voice is not supported in this browser.', { variant: 'warning' });
                            return;
                          }
                          speakKitchenOrder(o);
                        }}
                        sx={{
                          width: 36,
                          height: 36,
                          border: '1px solid',
                          borderColor: 'divider',
                          borderRadius: 2,
                          bgcolor: 'background.paper',
                        }}
                      >
                        <VolumeUpIcon fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                </Stack>
              </Box>

              <Box sx={{ px: 2, py: 1.5 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700} letterSpacing={0.6} sx={{ display: 'block', mb: 1 }}>
                  LINE ITEMS
                </Typography>
                <Stack spacing={1}>
                  {(o.items || []).map((it) => {
                    const line = it.line_status || 'pending';
                    const subtotal = Number(it.price_snapshot) * it.quantity;
                    return (
                      <Paper
                        key={it.id}
                        elevation={0}
                        sx={{
                          borderRadius: 2,
                          border: '1px solid',
                          borderColor: line === 'done' ? 'success.light' : 'divider',
                          bgcolor: line === 'done' ? 'rgba(27, 153, 139, 0.08)' : 'background.paper',
                          px: 1.5,
                          py: 1.25,
                          display: 'grid',
                          gridTemplateColumns: { xs: '1fr', sm: '1fr auto' },
                          gap: { xs: 1.25, sm: 2 },
                          alignItems: 'center',
                        }}
                      >
                        <Box sx={{ minWidth: 0, textAlign: 'left' }}>
                          <Typography fontWeight={700} sx={{ fontSize: '1rem' }}>
                            {it.quantity}× {it.product?.name || 'Item'}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            ₹{subtotal.toFixed(2)}
                          </Typography>
                        </Box>
                        <Box
                          sx={{
                            justifySelf: { xs: 'stretch', sm: 'end' },
                            display: 'flex',
                            justifyContent: { xs: 'flex-end', sm: 'flex-end' },
                          }}
                        >
                          <ToggleButtonGroup
                            size="small"
                            exclusive
                            value={line}
                            onChange={(_, v) => v && setLine(o.id, it.id, v)}
                            disabled={o.status === 'done'}
                            sx={{
                              '& .MuiToggleButton-root': {
                                px: 1.25,
                                py: 0.75,
                                borderRadius: '10px !important',
                                mx: 0.25,
                                border: '1px solid',
                                borderColor: 'divider',
                              },
                              '& .Mui-selected': {
                                bgcolor: 'primary.main',
                                color: 'primary.contrastText',
                                borderColor: 'primary.dark',
                                '&:hover': { bgcolor: 'primary.dark' },
                              },
                            }}
                          >
                            {LINE.map(({ value, label, icon: Icon }) => (
                              <ToggleButton key={value} value={value} aria-label={label}>
                                <Stack direction="row" alignItems="center" spacing={0.5} component="span">
                                  <Icon fontSize="small" />
                                  <Typography variant="caption" fontWeight={700} sx={{ display: { xs: 'none', md: 'inline' } }}>
                                    {label}
                                  </Typography>
                                </Stack>
                              </ToggleButton>
                            ))}
                          </ToggleButtonGroup>
                        </Box>
                      </Paper>
                    );
                  })}
                </Stack>

                <Divider sx={{ my: 2 }} />

                <Box
                  sx={{
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 2,
                    py: 1.25,
                    px: 1.5,
                    mb: 2,
                    borderRadius: 2,
                    bgcolor: 'action.hover',
                    border: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <Typography variant="subtitle1" fontWeight={700} color="text.primary" sx={{ lineHeight: 1.25, flexShrink: 0 }}>
                    Order total
                  </Typography>
                  <Typography
                    variant="subtitle1"
                    component="div"
                    fontWeight={800}
                    color="secondary"
                    sx={{
                      textAlign: 'right',
                      fontVariantNumeric: 'tabular-nums',
                      whiteSpace: 'nowrap',
                      lineHeight: 1.25,
                      m: 0,
                      minWidth: 0,
                    }}
                  >
                    ₹{Number(o.total_amount).toFixed(2)}
                  </Typography>
                </Box>

                <Typography variant="caption" color="text.secondary" fontWeight={700} letterSpacing={0.6} sx={{ display: 'block', mb: 1 }}>
                  ORDER STAGE
                </Typography>
                <Stack direction="row" flexWrap="wrap" gap={1}>
                  {STATUSES.map((st) => (
                    <Button
                      key={st}
                      size="small"
                      variant={o.status === st ? 'contained' : 'outlined'}
                      color={st === 'done' ? 'success' : st === 'accepted' ? 'success' : st === 'preparing' ? 'warning' : 'secondary'}
                      onClick={() => setStatus(o.id, st)}
                      disabled={o.status === 'done' && st !== 'done'}
                      sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, minWidth: 0, height: 34 }}
                    >
                      {STATUS_LABELS[st]}
                    </Button>
                  ))}
                </Stack>
              </Box>
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Drawer anchor="right" open={stockOpen} onClose={() => setStockOpen(false)} slotProps={{ paper: { sx: { width: { xs: '100%', sm: 380 } } } }}>
        <Box sx={{ p: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
          <Typography variant="h6" fontWeight={800}>
            Stock
          </Typography>
          <Typography variant="caption" color="text.secondary">
            You can hide an item even if stock remains. You cannot show it again until stock is above 0 (super admin restocks). At 0 stock the item goes off the counter automatically.
          </Typography>
        </Box>
        <List sx={{ py: 0 }}>
          {products.map((p) => (
            <ListItem
              key={p.id}
              secondaryAction={
                <Box
                  component="span"
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    height: 40,
                    pr: 1,
                  }}
                >
                  <Switch
                    checked={p.is_available}
                    onChange={() => toggleStock(p)}
                    color="success"
                    size="small"
                    edge="end"
                    disabled={Number(p.stock_quantity) === 0 && !p.is_available}
                  />
                </Box>
              }
              alignItems="center"
              sx={{
                borderBottom: '1px solid',
                borderColor: 'divider',
                minHeight: 56,
                py: 0.75,
                px: 2,
              }}
            >
              <ListItemText
                primary={p.name}
                secondary={`Qty ${Number(p.stock_quantity)} · ${p.is_available ? 'On counter menu' : 'Hidden from order desk'}`}
                slotProps={{
                  primary: { variant: 'body2', sx: { fontWeight: 600 } },
                  secondary: { variant: 'caption' },
                }}
                sx={{ my: 0, pr: 0.5 }}
              />
            </ListItem>
          ))}
        </List>
      </Drawer>
    </Box>
  );
}
