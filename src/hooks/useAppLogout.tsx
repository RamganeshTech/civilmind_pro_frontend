import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { useQueryClient } from '@tanstack/react-query';
import { useLogoutUser } from '../api_service/auth_api/authApi';
import { toast } from '../components/ui/toast/Toast';
import { logout } from '../features/slices/authSlice';

export const useAppLogout = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const queryClient = useQueryClient();
  const { mutateAsync: logoutAsync } = useLogoutUser();

  return useCallback(async () => {
    try {
      await logoutAsync();
    } catch (error: any) {
      toast.error(error.message || 'Failed to logout from server');
    } finally {
      dispatch(logout());
      queryClient.clear();
      navigate('/login', { replace: true });
    }
  }, [logoutAsync, dispatch, queryClient, navigate]);
};