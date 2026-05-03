import { useEffect } from 'react';
import { useSnackbar } from 'notistack';
import { setNotifyHandler, clearNotifyHandler } from '../notifyBus';

export default function ToastListener() {
  const { enqueueSnackbar } = useSnackbar();

  useEffect(() => {
    setNotifyHandler((payload) => {
      let variant = 'info';
      if (payload.type === 'order_deleted') variant = 'warning';
      else if (payload.type === 'order_created') variant = 'success';
      else if (payload.type === 'stock_depleted') variant = 'error';
      else if (payload.type === 'product_stock') variant = payload.is_available === false ? 'warning' : 'success';
      enqueueSnackbar(payload.message, { variant, anchorOrigin: { vertical: 'top', horizontal: 'right' } });
    });
    return () => clearNotifyHandler();
  }, [enqueueSnackbar]);

  return null;
}
