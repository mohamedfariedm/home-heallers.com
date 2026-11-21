import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import client from '@/framework/utils';
import toast from 'react-hot-toast';
import { routes } from '@/config/routes';
import type {
  B2bCreditNoteInput,
  B2bDebitNoteInput,
  B2bInvoicePreviewInput,
  B2bIssueInvoiceInput,
  CreateB2bReservationInput,
} from '@/types/b2b';

function b2bErrorMessage(error: any, fallback: string): string {
  const code = error?.response?.data?.code as string | undefined;
  const message =
    error?.response?.data?.message || error?.message || fallback;
  switch (code) {
    case 'session_not_billable':
      return 'One or more sessions are not billable';
    case 'session_already_invoiced':
      return 'One or more sessions are already invoiced';
    case 'b2b_device_missing':
      return 'B2B ZATCA device is not configured';
    case 'invoice_not_cleared':
      return 'Invoice must be CLEARED before this action';
    case 'no_destination':
      return 'No WhatsApp destination on the center';
    default:
      return message;
  }
}

function invalidateB2bInvoices(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: [routes.b2bInvoices.index] });
}

export function useB2bSessions(param: string) {
  return useQuery<any, Error>({
    queryKey: [routes.b2bSessions.index, param],
    queryFn: () => client.b2b.sessions(param),
  });
}

export function useCreateB2bReservation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: CreateB2bReservationInput) => {
      const response: any = await client.b2b.createReservation(input);
      return response?.data?.data ?? response?.data ?? response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [routes.reservations.index] });
      toast.success('B2B reservation created');
    },
    onError: (error: any) => {
      const code = error?.response?.data?.code;
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to create B2B reservation';
      if (code === 'center_not_b2b_ready') {
        toast.error('Center is not B2B ready');
      } else if (code === 'service_price_missing') {
        toast.error('Service price is missing for this center');
      } else {
        toast.error(message);
      }
    },
  });
}

export function useVerifyB2bSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => client.b2b.verifySession(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [routes.b2bSessions.index] });
      toast.success('Session verified');
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message || error?.message || 'Verify failed'
      );
    },
  });
}

export function useUnverifyB2bSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => client.b2b.unverifySession(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [routes.b2bSessions.index] });
      toast.success('Session unverified');
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message || error?.message || 'Unverify failed'
      );
    },
  });
}

export function useBulkVerifyB2bSessions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (ids: number[]) => {
      const response: any = await client.b2b.verifyBulk(ids);
      return response?.data?.data ?? response?.data ?? response;
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: [routes.b2bSessions.index] });
      const verified = data?.verified?.length ?? 0;
      const skipped = data?.skipped?.length ?? 0;
      if (skipped > 0) {
        toast.success(`Verified ${verified}; skipped ${skipped}`);
      } else {
        toast.success(`Verified ${verified} session(s)`);
      }
    },
    onError: (error: any) => {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          'Bulk verify failed'
      );
    },
  });
}

export function useCenterB2bContext(
  centerId: number | null | undefined,
  serviceId: number | string | null | undefined
) {
  return useQuery<any, Error>({
    queryKey: [
      routes.centers.index,
      'b2b-context',
      centerId,
      serviceId,
    ],
    queryFn: () => client.centers.b2bContext(Number(centerId), Number(serviceId)),
    enabled: !!centerId && !!serviceId,
  });
}

export function useB2bInvoices(param: string) {
  return useQuery<any, Error>({
    queryKey: [routes.b2bInvoices.index, param],
    queryFn: () => client.b2b.invoices(param),
  });
}

export function useB2bInvoice(id: number | string | null | undefined) {
  return useQuery<any, Error>({
    queryKey: [routes.b2bInvoices.index, id],
    queryFn: () => client.b2b.invoice(id as string | number),
    enabled: !!id,
  });
}

export function usePreviewB2bInvoices() {
  return useMutation({
    mutationFn: async (input: B2bInvoicePreviewInput) => {
      const response: any = await client.b2b.previewInvoices(input);
      return response?.data?.data ?? response?.data ?? response;
    },
    onError: (error: any) => {
      toast.error(b2bErrorMessage(error, 'Preview failed'));
    },
  });
}

export function useIssueB2bInvoices() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: B2bIssueInvoiceInput) => {
      const response: any = await client.b2b.issueInvoices(input);
      return response?.data?.data ?? response?.data ?? response;
    },
    onSuccess: (data: any) => {
      invalidateB2bInvoices(queryClient);
      queryClient.invalidateQueries({ queryKey: [routes.b2bSessions.index] });
      const list = Array.isArray(data) ? data : data ? [data] : [];
      const numbers = list
        .map((inv: any) => inv?.invoice_number)
        .filter(Boolean)
        .join(', ');
      toast.success(
        numbers
          ? `Issued: ${numbers}`
          : `Issued ${list.length || 1} invoice(s)`
      );
    },
    onError: (error: any) => {
      toast.error(b2bErrorMessage(error, 'Failed to issue invoice'));
    },
  });
}

export function useRetryB2bInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number | string) => client.b2b.retryInvoice(id),
    onSuccess: () => {
      invalidateB2bInvoices(queryClient);
      toast.success('Retry queued');
    },
    onError: (error: any) => {
      toast.error(b2bErrorMessage(error, 'Retry failed'));
    },
  });
}

export function useB2bCreditNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: number | string;
      input: B2bCreditNoteInput;
    }) => {
      const response: any = await client.b2b.creditNote(id, input);
      return response?.data?.data ?? response?.data ?? response;
    },
    onSuccess: () => {
      invalidateB2bInvoices(queryClient);
      toast.success('Credit note issued');
    },
    onError: (error: any) => {
      toast.error(b2bErrorMessage(error, 'Credit note failed'));
    },
  });
}

export function useB2bDebitNote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      input,
    }: {
      id: number | string;
      input: B2bDebitNoteInput;
    }) => {
      const response: any = await client.b2b.debitNote(id, input);
      return response?.data?.data ?? response?.data ?? response;
    },
    onSuccess: () => {
      invalidateB2bInvoices(queryClient);
      toast.success('Debit note issued');
    },
    onError: (error: any) => {
      toast.error(b2bErrorMessage(error, 'Debit note failed'));
    },
  });
}

export function useB2bSendPreview(id: number | string | null, enabled = false) {
  return useQuery<any, Error>({
    queryKey: [routes.b2bInvoices.index, id, 'send-preview'],
    queryFn: () => client.b2b.sendPreview(id as string | number),
    enabled: !!id && enabled,
    retry: false,
  });
}

export function useSendB2bInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      to,
    }: {
      id: number | string;
      to: string;
    }) => {
      const response: any = await client.b2b.send(id, { to });
      return response?.data?.data ?? response?.data ?? response;
    },
    onSuccess: () => {
      invalidateB2bInvoices(queryClient);
      toast.success('Sent via WhatsApp');
    },
    onError: (error: any) => {
      toast.error(b2bErrorMessage(error, 'Send failed'));
    },
  });
}

export async function downloadB2bInvoicePdf(
  id: number | string,
  fileName?: string
) {
  const blob = await client.b2b.invoicePdfBlob(id);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName || `b2b-invoice-${id}.pdf`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function downloadB2bInvoiceXml(
  id: number | string,
  fileName?: string
) {
  const blob = await client.b2b.invoiceXmlBlob(id);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName || `b2b-invoice-${id}.xml`;
  a.click();
  URL.revokeObjectURL(url);
}
