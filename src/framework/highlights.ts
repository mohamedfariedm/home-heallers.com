import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import client from '@/framework/utils';
import toast from 'react-hot-toast';
import { useTranslation } from 'react-i18next';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { routes } from '@/config/routes';

export function useHighlights(queryString: string) {
  return useQuery<any, Error>({
    queryKey: [routes.highlights.index, queryString],
    queryFn: () => client.highlights.all(queryString),
  });
}

export function useHighlightDetail(id?: string | number) {
  return useQuery<any, Error>({
    queryKey: [routes.highlights.index, 'detail', id],
    queryFn: async () => {
      const res: any = await client.highlights.findOne(id!);
      // Envelope returns array under data, item at data[0] or data
      const data = res?.data;
      if (Array.isArray(data)) return data[0] ?? null;
      return data ?? null;
    },
    enabled: id !== undefined && id !== null && id !== '',
  });
}

export const useCreateHighlight = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation('highlights');

  return useMutation({
    mutationFn: (data: FormData) => client.highlights.create(data),
    onSuccess: (res: any) => {
      toast.success(t('highlights_created'));
      queryClient.invalidateQueries({ queryKey: [routes.highlights.index] });
    },
    onError: (err: any) => {
      toast.error(err?.message || t('highlights_create_failed'));
    },
  });
};

export const useUpdateHighlight = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation('highlights');

  return useMutation({
    mutationFn: ({ id, data }: { id: string | number; data: FormData | Record<string, any> }) =>
      client.highlights.update({ id, data }),
    onSuccess: (_, variables) => {
      toast.success(t('highlights_updated'));
      queryClient.invalidateQueries({ queryKey: [routes.highlights.index] });
      queryClient.invalidateQueries({
        queryKey: [routes.highlights.index, 'detail', String(variables.id)],
      });
    },
    onError: (err: any) => {
      toast.error(err?.message || t('highlights_update_failed'));
    },
  });
};

export const useDeleteHighlight = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation('highlights');

  return useMutation({
    mutationFn: (id: string | number) => client.highlights.delete(id),
    onSuccess: () => {
      toast.success(t('highlights_deleted'));
      queryClient.invalidateQueries({ queryKey: [routes.highlights.index] });
    },
    onError: (err: any) => {
      toast.error(err?.message || t('highlights_delete_failed'));
    },
  });
};

export const useToggleHighlightActive = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation('highlights');

  return useMutation({
    mutationFn: (id: string | number) => client.highlights.toggleActive(id),
    onSuccess: (_, id) => {
      toast.success(t('highlights_status_updated'));
      queryClient.invalidateQueries({ queryKey: [routes.highlights.index] });
      queryClient.invalidateQueries({
        queryKey: [routes.highlights.index, 'detail', String(id)],
      });
    },
    onError: (err: any) => {
      toast.error(err?.message || t('highlights_status_failed'));
    },
  });
};

export const useAddHighlightElement = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation('highlights');
  const { closeModal } = useModal();

  return useMutation({
    mutationFn: ({ highlightId, data }: { highlightId: string | number; data: FormData }) =>
      client.highlights.elements.create({ highlightId, data }),
    onSuccess: (_, variables) => {
      toast.success(t('highlights_el_added'));
      queryClient.invalidateQueries({ queryKey: [routes.highlights.index] });
      queryClient.invalidateQueries({
        queryKey: [routes.highlights.index, 'detail', String(variables.highlightId)],
      });
      closeModal();
    },
    onError: (err: any) => {
      toast.error(err?.message || t('highlights_el_add_failed'));
    },
  });
};

export const useUpdateHighlightElement = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation('highlights');
  const { closeModal } = useModal();

  return useMutation({
    mutationFn: ({
      highlightId,
      elementId,
      data,
    }: {
      highlightId: string | number;
      elementId: string | number;
      data: FormData;
    }) => client.highlights.elements.update({ highlightId, elementId, data }),
    onSuccess: (_, variables) => {
      toast.success(t('highlights_el_updated'));
      queryClient.invalidateQueries({ queryKey: [routes.highlights.index] });
      queryClient.invalidateQueries({
        queryKey: [routes.highlights.index, 'detail', String(variables.highlightId)],
      });
      closeModal();
    },
    onError: (err: any) => {
      toast.error(err?.message || t('highlights_el_update_failed'));
    },
  });
};

export const useDeleteHighlightElement = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation('highlights');

  return useMutation({
    mutationFn: ({
      highlightId,
      elementId,
    }: {
      highlightId: string | number;
      elementId: string | number;
    }) => client.highlights.elements.delete({ highlightId, elementId }),
    onSuccess: (_, variables) => {
      toast.success(t('highlights_el_deleted'));
      queryClient.invalidateQueries({ queryKey: [routes.highlights.index] });
      queryClient.invalidateQueries({
        queryKey: [routes.highlights.index, 'detail', String(variables.highlightId)],
      });
    },
    onError: (err: any) => {
      toast.error(err?.message || t('highlights_el_delete_failed'));
    },
  });
};

export const useToggleHighlightElementActive = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation('highlights');

  return useMutation({
    mutationFn: ({
      highlightId,
      elementId,
    }: {
      highlightId: string | number;
      elementId: string | number;
    }) => client.highlights.elements.toggleActive({ highlightId, elementId }),
    onSuccess: (_, variables) => {
      toast.success(t('highlights_el_status_updated'));
      queryClient.invalidateQueries({ queryKey: [routes.highlights.index] });
      queryClient.invalidateQueries({
        queryKey: [routes.highlights.index, 'detail', String(variables.highlightId)],
      });
    },
    onError: (err: any) => {
      toast.error(err?.message || t('highlights_el_status_failed'));
    },
  });
};

export function useHighlightSettings() {
  return useQuery<any, Error>({
    queryKey: [routes.highlights.index, 'settings'],
    queryFn: async () => {
      const res: any = await client.highlights.settings.get();
      return res?.data ?? res;
    },
  });
}

export const useUpdateHighlightSettings = () => {
  const queryClient = useQueryClient();
  const { t } = useTranslation('highlights');
  const { closeModal } = useModal();

  return useMutation({
    mutationFn: (data: { highlight_image_duration_seconds: number }) =>
      client.highlights.settings.update(data),
    onSuccess: () => {
      toast.success(t('highlights_settings_updated'));
      queryClient.invalidateQueries({
        queryKey: [routes.highlights.index, 'settings'],
      });
      closeModal();
    },
    onError: (err: any) => {
      toast.error(err?.message || t('highlights_settings_failed'));
    },
  });
};
