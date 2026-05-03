import { Box, Chip, Stack, Typography } from '@mui/material';
import { STATUS_LABELS } from '../utils/constants';
import { formatOrderNumberDisplay } from '../utils/formatOrder';

const LINE_LABELS = {
  pending: 'Pending',
  preparing: 'Preparing',
  done: 'Done',
};

const metaChipSx = {
  height: 32,
  minHeight: 32,
  maxHeight: 32,
  boxSizing: 'border-box',
  borderStyle: 'solid',
  borderWidth: 1,
  '& .MuiChip-label': {
    px: 1.25,
    py: 0,
    lineHeight: 1.2,
    display: 'inline-flex',
    alignItems: 'center',
  },
};

function orderStatusChipProps(status) {
  switch (status) {
    case 'done':
      return {
        color: 'success',
        variant: 'outlined',
        sx: { ...metaChipSx, fontWeight: 700, borderColor: 'success.main', bgcolor: 'rgba(27, 153, 139, 0.06)' },
      };
    case 'accepted':
      return {
        color: 'success',
        variant: 'filled',
        sx: { ...metaChipSx, fontWeight: 700, borderColor: 'success.dark' },
      };
    case 'preparing':
      return {
        color: 'warning',
        variant: 'filled',
        sx: { ...metaChipSx, fontWeight: 700, borderColor: 'warning.dark' },
      };
    case 'pending':
    default:
      return {
        color: 'secondary',
        variant: 'filled',
        sx: { ...metaChipSx, fontWeight: 700, borderColor: 'secondary.dark' },
      };
  }
}

function lineChipProps(line) {
  const l = line || 'pending';
  switch (l) {
    case 'done':
      return { color: 'success', variant: 'outlined', size: 'small' };
    case 'preparing':
      return { color: 'warning', variant: 'outlined', size: 'small' };
    default:
      return { color: 'default', variant: 'outlined', size: 'small' };
  }
}

function formatPlacedAt(order) {
  const raw = order.created_at || order.createdAt;
  if (!raw) return null;
  return new Date(raw).toLocaleString(undefined, {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Rich order receipt block for dialogs (counter, admin, etc.).
 * @param {{ order: object; showLineStatus?: boolean }} props
 */
export default function OrderReceiptSummary({ order, showLineStatus = true }) {
  if (!order) return null;

  const placed = formatPlacedAt(order);
  const createdRaw = order.created_at || order.createdAt;
  const serviceDate =
    order.service_date ||
    (createdRaw
      ? new Date(createdRaw).toLocaleDateString(undefined, { year: 'numeric', month: '2-digit', day: '2-digit' })
      : '—');
  const statusProps = orderStatusChipProps(order.status);

  return (
    <Box sx={{ bgcolor: 'background.paper' }}>
      <Box
        sx={{
          height: 5,
          borderRadius: '12px 12px 0 0',
          background: (t) =>
            `linear-gradient(90deg, ${t.palette.primary.main} 0%, ${t.palette.secondary.main} 55%, ${t.palette.warning.light} 100%)`,
        }}
      />
      <Box sx={{ px: 2.5, pt: 2.5, pb: 2 }}>
        <Typography variant="overline" color="text.secondary" sx={{ letterSpacing: 1.2, fontWeight: 700, display: 'block', mb: 1 }}>
          Order summary
        </Typography>

        <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mb: 2 }}>
          <Chip
            label={`Token #${order.daily_token ?? '—'}`}
            color="primary"
            variant="filled"
            sx={{ ...metaChipSx, fontWeight: 800, borderColor: 'primary.dark' }}
          />
          <Chip label={STATUS_LABELS[order.status] || order.status} {...statusProps} />
          <Chip
            label={serviceDate}
            variant="outlined"
            color="default"
            sx={{ ...metaChipSx, fontWeight: 600, borderColor: 'divider', bgcolor: 'background.paper' }}
          />
        </Stack>

        <Box
          sx={{
            p: 1.75,
            mb: 2,
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'action.hover',
          }}
        >
          <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ display: 'block', mb: 0.5 }}>
            Order number
          </Typography>
          <Typography variant="h6" fontWeight={800} color="secondary" sx={{ fontVariantNumeric: 'tabular-nums', lineHeight: 1.3 }}>
            {formatOrderNumberDisplay(order.order_number)}
          </Typography>
          {placed && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
              Placed · {placed}
            </Typography>
          )}
        </Box>

        <Typography variant="caption" color="text.secondary" fontWeight={700} letterSpacing={0.6} sx={{ display: 'block', mb: 1.25 }}>
          LINE ITEMS
        </Typography>

        <Stack spacing={1.25}>
          {(order.items || []).map((it) => {
            const qty = it.quantity;
            const unit = Number(it.price_snapshot);
            const subtotal = unit * qty;
            const line = it.line_status || 'pending';
            return (
              <Box
                key={it.id}
                sx={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto',
                  alignItems: 'start',
                  gap: 1.5,
                  py: 1.25,
                  px: 1.5,
                  borderRadius: 2,
                  border: '1px solid',
                  borderColor: line === 'done' ? 'success.light' : 'divider',
                  bgcolor: line === 'done' ? 'rgba(27, 153, 139, 0.06)' : 'background.paper',
                }}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography fontWeight={700} sx={{ fontSize: '0.95rem' }}>
                    {qty}× {it.product?.name || 'Item'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.35 }}>
                    ₹{unit.toFixed(2)} each{qty > 1 ? ` · ${qty} pcs` : ''}
                  </Typography>
                  {showLineStatus && (
                    <Box sx={{ mt: 0.75 }}>
                      <Chip label={LINE_LABELS[line] || line} {...lineChipProps(line)} sx={{ fontWeight: 600 }} />
                    </Box>
                  )}
                </Box>
                <Typography
                  fontWeight={800}
                  color="secondary"
                  sx={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', alignSelf: 'center', fontSize: '1rem' }}
                >
                  ₹{subtotal.toFixed(2)}
                </Typography>
              </Box>
            );
          })}
        </Stack>

        <Box
          sx={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 2,
            mt: 2.5,
            py: 1.5,
            px: 2,
            borderRadius: 2,
            bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(103, 58, 183, 0.08)'),
            border: '1px solid',
            borderColor: 'secondary.light',
          }}
        >
          <Typography variant="subtitle1" fontWeight={800} color="text.primary" sx={{ lineHeight: 1.25 }}>
            Total
          </Typography>
          <Typography
            variant="h6"
            component="div"
            fontWeight={800}
            color="secondary"
            sx={{ fontVariantNumeric: 'tabular-nums', lineHeight: 1.25, m: 0 }}
          >
            ₹{Number(order.total_amount).toFixed(2)}
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
