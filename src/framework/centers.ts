import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import client from '@/framework/utils';
import toast from 'react-hot-toast';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { routes } from '@/config/routes';
import type {
    CenterServicePriceInput,
    CreateCenterReceiptInput,
    ReceiptAllocationInput,
} from '@/types/b2b';

export function useCenters(param: string) {
    return useQuery<any, Error>({
        queryKey: [routes.centers.index, param],
        queryFn: () => client.centers.all(param),
    });
}

export const useCreateCenter = ({ closeOnSuccess = true } = {}) => {
    const queryClient = useQueryClient();
    const { closeModal } = useModal();

    const { mutate, mutateAsync, isPending } = useMutation({
        mutationFn: async (input: any) => {
            const response: any = await client.centers.create(input);
            const created = response?.data?.data || response?.data;
            // The API wraps the new center in a one-item list.
            return Array.isArray(created) ? created[0] : created;
        },
        onSuccess() {
            queryClient.invalidateQueries({ queryKey: [routes.centers.index] });
            toast.success('Center created successfully');
            if (closeOnSuccess) closeModal();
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
        queryKey: [routes.centers.index, centerId, 'category-prices'],
        queryFn: () => client.centers.servicePrices(Number(centerId)),
        enabled: !!centerId,
        // Show a failure right away instead of ~7s of silent retries.
        retry: false,
    });
}

export function useUpsertCenterServicePrice(centerId: number) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (input: CenterServicePriceInput) =>
            client.centers.upsertServicePrice(centerId, input),
        onSuccess: () => {
            queryClient.invalidateQueries({
                queryKey: [routes.centers.index, centerId, 'category-prices'],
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
                queryKey: [routes.centers.index, centerId, 'category-prices'],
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

/* ------------------------------------------------------------------ *
 * Phase 3 — center account: statement, summary, receipts
 * ------------------------------------------------------------------ */

const CENTER_ACCOUNT_KEY = 'center-account';

function invalidateCenterAccount(queryClient: ReturnType<typeof useQueryClient>) {
    queryClient.invalidateQueries({ queryKey: [routes.centers.index, CENTER_ACCOUNT_KEY] });
}

function centerAccountErrorMessage(error: any, fallback: string): string {
    const code = error?.response?.data?.code as string | undefined;
    const message =
        error?.response?.data?.message || error?.message || fallback;
    switch (code) {
        case 'allocation_exceeds_receipt':
            return 'Allocated amount exceeds the receipt amount';
        case 'allocation_exceeds_outstanding':
            return 'Allocated amount exceeds the invoice outstanding';
        case 'receipt_voided':
            return 'Receipt is voided';
        default:
            return message;
    }
}

export function useCenterStatement(
    centerId: number | null | undefined,
    param: string
) {
    return useQuery<any, Error>({
        queryKey: [routes.centers.index, CENTER_ACCOUNT_KEY, 'statement', centerId, param],
        queryFn: () => client.centers.statement(Number(centerId), param),
        enabled: !!centerId,
    });
}

export function useCenterAccountSummary(centerId: number | null | undefined) {
    return useQuery<any, Error>({
        queryKey: [routes.centers.index, CENTER_ACCOUNT_KEY, 'summary', centerId],
        queryFn: () => client.centers.accountSummary(Number(centerId)),
        enabled: !!centerId,
    });
}

export function useCenterReceipts(
    centerId: number | null | undefined,
    param: string
) {
    return useQuery<any, Error>({
        queryKey: [routes.centers.index, CENTER_ACCOUNT_KEY, 'receipts', centerId, param],
        queryFn: () => client.centers.receipts(Number(centerId), param),
        enabled: !!centerId,
    });
}

export function useCenterStatementSendPreview(
    centerId: number | null | undefined,
    param: string,
    enabled = false
) {
    return useQuery<any, Error>({
        queryKey: [
            routes.centers.index,
            CENTER_ACCOUNT_KEY,
            'statement-send-preview',
            centerId,
            param,
        ],
        queryFn: () => client.centers.statementSendPreview(Number(centerId), param),
        enabled: !!centerId && enabled,
        retry: false,
    });
}

export function useSendCenterStatement() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (input: {
            centerId: number | string;
            to: string;
            from: string;
            to_date: string;
        }) => {
            const response: any = await client.centers.statementSend(
                Number(input.centerId),
                {
                    to: input.to,
                    from: input.from,
                    to_date: input.to_date,
                }
            );
            return response?.data?.data ?? response?.data ?? response;
        },
        onSuccess: () => {
            invalidateCenterAccount(queryClient);
            toast.success('Statement sent via WhatsApp');
        },
        onError: (error: any) => {
            toast.error(centerAccountErrorMessage(error, 'Failed to send statement'));
        },
    });
}

export function useCreateCenterReceipt(centerId: number) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (input: CreateCenterReceiptInput) => {
            const formData = new FormData();
            formData.append('amount', String(input.amount));
            formData.append('received_at', input.received_at);
            formData.append('method', input.method);
            if (input.bank_reference) {
                formData.append('bank_reference', input.bank_reference);
            }
            if (input.notes) {
                formData.append('notes', input.notes);
            }
            if (input.attachment) {
                formData.append('attachment', input.attachment);
            }
            input.allocations.forEach((allocation, index) => {
                formData.append(
                    `allocations[${index}][invoice_id]`,
                    String(allocation.invoice_id)
                );
                formData.append(
                    `allocations[${index}][amount]`,
                    String(allocation.amount)
                );
            });

            const response: any = await client.centers.createReceipt(centerId, formData);
            return response?.data?.data ?? response?.data ?? response;
        },
        onSuccess: () => {
            invalidateCenterAccount(queryClient);
            toast.success('Receipt recorded');
        },
        onError: (error: any) => {
            toast.error(centerAccountErrorMessage(error, 'Failed to record receipt'));
        },
    });
}

export function useAllocateCenterReceipt() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (input: {
            receiptId: number | string;
            allocations: ReceiptAllocationInput[];
        }) => {
            const response: any = await client.centers.allocateReceipt(input.receiptId, {
                allocations: input.allocations.map((allocation) => ({
                    invoice_id: allocation.invoice_id,
                    amount: allocation.amount,
                })),
            });
            return response?.data?.data ?? response?.data ?? response;
        },
        onSuccess: () => {
            invalidateCenterAccount(queryClient);
            toast.success('Receipt allocated');
        },
        onError: (error: any) => {
            toast.error(centerAccountErrorMessage(error, 'Failed to allocate receipt'));
        },
    });
}

export function useVoidCenterReceipt() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (input: { receiptId: number | string; reason: string }) => {
            const response: any = await client.centers.voidReceipt(input.receiptId, {
                reason: input.reason,
            });
            return response?.data?.data ?? response?.data ?? response;
        },
        onSuccess: () => {
            invalidateCenterAccount(queryClient);
            toast.success('Receipt voided');
        },
        onError: (error: any) => {
            toast.error(centerAccountErrorMessage(error, 'Failed to void receipt'));
        },
    });
}

export async function downloadCenterStatementPdf(
    centerId: number | string,
    param: string,
    fileName?: string
) {
    try {
        const blob = await client.centers.statementPdfBlob(Number(centerId), param);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName || `center-statement-${centerId}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
    } catch (error: any) {
        toast.error(centerAccountErrorMessage(error, 'Failed to download statement PDF'));
        throw error;
    }
}
