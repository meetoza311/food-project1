import { useEffect, useState } from 'react';
import {
  Typography,
  Stack,
  Button,
  Paper,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  TextField,
  MenuItem,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  Box,
  Container,
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import api from '../api/client';
import { fetchOrders } from '../features/ordersSlice';
import { useDispatch } from 'react-redux';
import { STATUS_LABELS } from '../utils/constants';
import { downloadBlob } from '../utils/downloadBlob';
import { formatOrderNumberDisplay } from '../utils/formatOrder';
import OrderReceiptSummary from '../components/OrderReceiptSummary';

function todayYmd() {
  return new Date().toISOString().slice(0, 10);
}

export default function AdminOrdersPage() {
  const dispatch = useDispatch();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState(todayYmd);
  const [dateTo, setDateTo] = useState(todayYmd);
  const [status, setStatus] = useState('');
  const [detail, setDetail] = useState(null);

  const load = () => {
    setLoading(true);
    const params = {};
    if (dateFrom) params.date_from = dateFrom;
    if (dateTo) params.date_to = dateTo;
    if (status) params.status = status;
    api
      .get('/api/orders', { params })
      .then(({ data }) => setRows(data))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount: use initial today state
  }, []);

  const apply = () => {
    load();
    dispatch(fetchOrders({}));
  };

  const remove = async (o) => {
    if (!window.confirm(`Delete order ${formatOrderNumberDisplay(o.order_number)}? This notifies kitchen & counter.`)) return;
    await api.delete(`/api/orders/${o.id}`);
    load();
    dispatch(fetchOrders({}));
  };

  const pdf = async (id, num) => {
    const res = await api.get(`/api/orders/${id}/invoice`, { responseType: 'blob' });
    const safe = String(formatOrderNumberDisplay(num)).replace(/\//g, '-');
    downloadBlob(res.data, `invoice-${safe}.pdf`);
  };

  const resetToday = () => {
    const t = todayYmd();
    setDateFrom(t);
    setDateTo(t);
    setStatus('');
    setLoading(true);
    api
      .get('/api/orders', { params: { date_from: t, date_to: t } })
      .then(({ data }) => setRows(data))
      .finally(() => setLoading(false));
    dispatch(fetchOrders({}));
  };

  return (
    <Container maxWidth="lg" disableGutters sx={{ px: { xs: 0, sm: 2 } }}>
      <Stack spacing={3}>
        <Box>
          <Typography variant="h4" fontWeight={800} color="secondary" gutterBottom sx={{ fontSize: { xs: '1.65rem', sm: '2rem' } }}>
            All orders
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Defaults to <strong>today</strong>. Change dates and apply, or use &quot;Today only&quot; to reset.
          </Typography>
        </Box>

        <Paper
          className="amba-filter-panel"
          elevation={0}
          sx={{
            p: 2.5,
            borderRadius: 3,
            border: '1px solid',
            borderColor: 'divider',
            background: 'linear-gradient(135deg, #fff 0%, #faf8ff 100%)',
          }}
        >
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'flex-end' }} flexWrap="wrap">
            <TextField
              type="date"
              label="From"
              size="small"
              slotProps={{ inputLabel: { shrink: true } }}
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              sx={{ minWidth: 170 }}
            />
            <TextField
              type="date"
              label="To"
              size="small"
              slotProps={{ inputLabel: { shrink: true } }}
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              sx={{ minWidth: 170 }}
            />
            <TextField select label="Status" size="small" value={status} onChange={(e) => setStatus(e.target.value)} sx={{ minWidth: 160 }}>
              <MenuItem value="">Any</MenuItem>
              {Object.keys(STATUS_LABELS).map((k) => (
                <MenuItem key={k} value={k}>
                  {STATUS_LABELS[k]}
                </MenuItem>
              ))}
            </TextField>
            <Button variant="contained" onClick={apply} sx={{ borderRadius: 2, textTransform: 'none' }}>
              Apply filters
            </Button>
            <Button onClick={resetToday} sx={{ borderRadius: 2, textTransform: 'none' }}>
              Today only
            </Button>
          </Stack>
        </Paper>

        <Paper
          sx={{
            borderRadius: 3,
            overflow: 'auto',
            maxWidth: '100%',
            WebkitOverflowScrolling: 'touch',
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Table size="small" sx={{ minWidth: 640 }}>
            <TableHead>
              <TableRow sx={{ bgcolor: 'action.hover' }}>
                <TableCell>Sr</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Token</TableCell>
                <TableCell>Order #</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Total</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.map((o, i) => (
                <TableRow key={o.id} hover sx={{ '& td': { py: 1.25 } }}>
                  <TableCell>{i + 1}</TableCell>
                  <TableCell>{o.service_date || '—'}</TableCell>
                  <TableCell>
                    <Chip size="small" label={`#${o.daily_token ?? '—'}`} />
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{formatOrderNumberDisplay(o.order_number)}</TableCell>
                  <TableCell>
                    <Chip size="small" label={STATUS_LABELS[o.status]} variant="outlined" />
                  </TableCell>
                  <TableCell align="right">₹{Number(o.total_amount).toFixed(2)}</TableCell>
                  <TableCell align="right">
                    <IconButton size="small" onClick={() => setDetail(o)} color="primary">
                      <VisibilityIcon fontSize="small" />
                    </IconButton>
                    <IconButton size="small" onClick={() => pdf(o.id, o.order_number)}>
                      <PictureAsPdfIcon fontSize="small" />
                    </IconButton>
                    <IconButton size="small" color="error" onClick={() => remove(o)}>
                      <DeleteOutlinedIcon fontSize="small" />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {!loading && !rows.length && (
            <Typography color="text.secondary" sx={{ p: 2 }}>
              No orders match.
            </Typography>
          )}
        </Paper>
      </Stack>

      <Dialog open={!!detail} onClose={() => setDetail(null)} maxWidth="sm" fullWidth slotProps={{ paper: { sx: { borderRadius: 3, overflow: 'hidden' } } }}>
        <DialogTitle sx={{ fontWeight: 800, pb: 0 }}>Order</DialogTitle>
        <DialogContent dividers sx={{ p: 0 }}>
          {detail && <OrderReceiptSummary order={detail} showLineStatus />}
        </DialogContent>
        <DialogActions sx={{ px: 2, pb: 2 }}>
          <Button onClick={() => setDetail(null)} sx={{ borderRadius: 2, textTransform: 'none' }}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
}
