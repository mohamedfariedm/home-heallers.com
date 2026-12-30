import { useQuery, useMutation, useQueryClient  } from '@tanstack/react-query';
import client from '@/framework/utils'
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { routes } from '@/config/routes';
import type { BulkPersonalCouponRequest } from '@/types/bulk-personal-coupon';

export function useCoupons(param:string) {

  return useQuery<any, Error>({queryKey: [routes.coupons.index,param], queryFn: () => client.coupons.all(param)});
};

export function useCoupon(couponId: string, enabled = true) {
  return useQuery<any, Error>({
    queryKey: [routes.coupons.index, couponId],
    queryFn: () => client.coupons.show(couponId),
    enabled: enabled && Boolean(couponId),
  });
}

export const useCreateCoupons = () => {

    const queryClient = useQueryClient();
    const { closeModal } = useModal();
    const { t } = useTranslation('forms');
  
    const {mutate, isPending} = useMutation({
      mutationFn: client.coupons.create,
      onSuccess() {
        queryClient.invalidateQueries({queryKey: [routes.coupons.index]})
        toast.success(t('coupon_form_created'))
        closeModal()
      },
      onError: (error) => {
        toast.error(t('coupon_form_error', { message: error?.message }))
      }
    })
  
    return { mutate, isPending}
  }

  export const useUpdateCoupons = () => {
    const queryClient = useQueryClient();
    const { closeModal } = useModal();
    const { t } = useTranslation('forms');
    const {mutate, isPending} = useMutation({
      mutationFn: client.coupons.update,
      onSuccess: () => {
        queryClient.invalidateQueries({queryKey: [routes.coupons.index]})
        toast.success(t('coupon_form_updated'))
        closeModal()
      },
      onError: (error) => {
        toast.error(t('coupon_form_error', { message: error?.message }))
      }
    })
  
    return { mutate, isPending}
  }


  export function useCreateBulkPersonalCoupons() {
    return useMutation({
      mutationFn: (input: BulkPersonalCouponRequest) => client.coupons.bulkPersonal(input),
    });
  }

  export const useDeleteCoupons = () => {

    const queryClient = useQueryClient();
    const { t } = useTranslation('forms');
    return useMutation({
      mutationFn: client.coupons.delete,
      onSuccess: () => queryClient.invalidateQueries({queryKey: [routes.coupons.index]}),
      onError: (error) => {
        toast.error(t('coupon_form_error', { message: error?.message }))
      }
    })
  }