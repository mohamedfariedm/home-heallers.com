import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import client from '@/framework/utils';
import toast from 'react-hot-toast';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { routes } from '@/config/routes';
import type { CenterServicePriceInput } from '@/types/b2b';

export function useCenters(param: string) {
    return useQuery<any, Error>({
        queryKey: [routes.centers.index, param],
        queryFn: () => client.centers.all(param),
    });
}

export const useCreateCenter = () => {
    const queryClient = useQueryClient();
    const { closeModal } = useModal();

    const { mutate, mutateAsync, isPending } = useMutation({
        mutationFn: async (input: any) => {
            const response: any = await client.centers.create(input);
            return response?.data?.data || response?.data;
        },
        onSuccess() {
            queryClient.invalidateQueries({ queryKey: [routes.centers.index] });
            toast.success('Center created successfully');
            closeModal();
        },
        onError: (error: any) => {
            const errorMessage = error?.response?.data?.message || error?.message || 'Failed to create center';
            toast.error(`Error: ${errorMessage}`);
        },
    });

    return { mutate, mutateAsync, isPending };
};

export const useUpdateCenter = () => {
    const queryClient = useQueryClient();
    const { closeModal } = useModal();
    return useMutation({
        mutationFn: async (input: any) => {
            const response = await client.centers.update(input);
            return response;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [routes.centers.index] });
            toast.success('Center updated successfully');
            closeModal();
        },
        onError: (error: any) => {
            toast.error(`Error: ${error?.message || 'Failed to update center'}`);
        },
    });
};

export const useDeleteCenter = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: client.centers.delete,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [routes.centers.index] });
            toast.success('Center deleted successfully');
        },
        onError: (error: any) => {
            toast.error(`Error: ${error?.message || 'Failed to delete center'}`);
        },
    });
};

export const useGetCenter = (id: number) => {
    return useQuery<any, Error>({
        queryKey: [routes.centers.index, id],
        queryFn: () => client.centers.findOne(id),
        enabled: !!id,
    });
};

export function useCenterServicePrices(centerId: number | null | undefined) {
    return useQuery<any, Error>({
        queryKey: [routes.centers.index, centerId, 'service-prices'],
        queryFn: () => client.centers.servicePrices(Number(centerId)),
        enabled: !!centerId,
    });
}

export function useUpsertCenterServicePrice(centerId: number) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (input: CenterServicePriceInput) =>
            client.centers.upsertServicePrice(centerId, input),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: [routes.centers.index, centerId, 'service-prices'],
            });
            toast.success('Price saved');
        },
        onError: (error: any) => {
            toast.error(
                error?.response?.data?.message ||
                    error?.message ||
                    'Failed to save price'
            );
        },
    });
}

export function useDeleteCenterServicePrice(centerId: number) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (priceId: number) =>
            client.centers.deleteServicePrice(centerId, priceId),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: [routes.centers.index, centerId, 'service-prices'],
            });
            toast.success('Price removed');
        },
        onError: (error: any) => {
            toast.error(
                error?.response?.data?.message ||
                    error?.message ||
                    'Failed to delete price'
            );
        },
    });
}
