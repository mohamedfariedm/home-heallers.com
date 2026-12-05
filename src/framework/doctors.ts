import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import client from '@/framework/utils'
import toast from 'react-hot-toast';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { routes } from '@/config/routes';

export function isActiveDoctor(doctor: {
  status?: boolean | number | string | null;
}) {
  const status = doctor?.status;
  return (
    status === true ||
    status === 1 ||
    status === '1' ||
    status === 'true' ||
    status === 'active'
  );
}

export function useDoctors(param: string) {
  return useQuery<any, Error>({ queryKey: [routes.doctors.index, param], queryFn: () => client.doctors.all(param) });
};

export type DoctorHistoryFilters = {
  history_date_from?: string;
  history_date_to?: string;
  /** Only this patient's bookings with the doctor. */
  history_client_id?: number;
  history_session_status?: string;
};

export type DoctorHistorySummary = {
  reservations_count: number;
  sessions_count: number;
  completed_sessions_count: number;
  patients_count: number;
  completed_patients_count: number;
};

export type DoctorPatientRow = {
  patient: { id: number; name?: { ar?: string; en?: string } } | null;
  completed_sessions: number;
  total_sessions: number;
  cancelled_sessions: number;
  reservations_count: number;
  last_session_date: string | null;
  link: string | null;
};

export type DoctorPatientsResponse = {
  data: DoctorPatientRow[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
  summary: {
    patients_count: number;
    completed_patients_count: number;
    completed_sessions_count: number;
    sessions_count: number;
  };
};

export type DoctorPatientsParams = {
  history_date_from?: string;
  history_date_to?: string;
  search?: string;
  sort_by?: 'completed_sessions' | 'total_sessions' | 'last_session_date' | 'name';
  sort_direction?: 'asc' | 'desc';
  per_page?: number;
  page?: number;
};

export function useDoctor(
  id: string | number,
  historyFilters?: DoctorHistoryFilters
) {
  return useQuery<any, Error>({
    queryKey: [routes.doctors.index, id, historyFilters],
    queryFn: () => client.doctors.findOne(Number(id), historyFilters),
    enabled: !!id,
    // Keep the profile mounted (and the active tab) while a history filter refetches.
    placeholderData: keepPreviousData,
  });
}

/** Patients a doctor has sessions with + completed counts. Feeds the Doctor Overview patient filter. */
export function useDoctorPatients(
  id: string | number,
  params?: DoctorPatientsParams
) {
  return useQuery<DoctorPatientsResponse, Error>({
    queryKey: [routes.doctors.index, id, 'patients', params],
    queryFn: () => client.doctors.patients(Number(id), params),
    enabled: !!id,
    placeholderData: keepPreviousData,
  });
}

export const useCreateDoctors = () => {
  const queryClient = useQueryClient();
  const { closeModal } = useModal();

  const { mutate, isPending } = useMutation({
    mutationFn: client.doctors.create,
    onSuccess() {
      queryClient.invalidateQueries({ queryKey: [routes.doctors.index] })
      toast.success('Doctor created successfully')
      closeModal()
    },
    onError: (error) => {
      toast.error(`Error ${error?.message}`)
    }
  })

  return { mutate, isPending }
}

export const useUpdateDoctors = () => {
  const queryClient = useQueryClient();
  const { closeModal } = useModal();
  return useMutation({
    mutationFn: client.doctors.update,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [routes.doctors.index] })
      toast.success('Doctor updated successfully')
      closeModal()
    },
    onError: (error) => {
      toast.error(`Error ${error?.message}`)
    }
  })
}

export const useDoctorsBulkPrice = () => {
  const queryClient = useQueryClient();
  const { closeModal } = useModal();
  return useMutation({
    mutationFn: client.doctors.bulkPrice,
    onSuccess: (response) => {
      queryClient.invalidateQueries({ queryKey: [routes.doctors.index] })
      queryClient.invalidateQueries({ queryKey: [routes.settings.index] })
      const count = response.data.data.doctors_updated
      toast.success(`${count} ${count === 1 ? 'doctor' : 'doctors'} updated`)
      closeModal()
    },
    onError: (error) => {
      toast.error(`Error ${error?.message}`)
    }
  })
}

export const useDeleteDoctors = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: client.doctors.delete,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [routes.doctors.index] }),
    onError: (error) => {
      toast.error(`Error ${error?.message}`)
    }
  })
}