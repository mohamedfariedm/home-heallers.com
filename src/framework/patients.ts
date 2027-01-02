import {
  keepPreviousData,
  useQuery,
  useMutation,
  useQueryClient,
  useInfiniteQuery,
} from '@tanstack/react-query';
import client from '@/framework/utils'
import toast from 'react-hot-toast';
import { useModal } from '@/app/shared/modal-views/use-modal';
import { routes } from '@/config/routes';

export const PATIENTS_PAGE_SIZE = 20;

export function usePatients(param:string) {

  return useQuery<any, Error>({queryKey: [routes.patients.index,param], queryFn: () => client.patients.all(param)});
};

/**
 * Infinite clients list — loads PATIENTS_PAGE_SIZE rows per page.
 * Statistics are requested only on the first page.
 */
export function useInfinitePatients(param: string) {
  const baseParams = new URLSearchParams(param);
  baseParams.delete('page');
  const limit = Number(baseParams.get('limit')) || PATIENTS_PAGE_SIZE;
  baseParams.set('limit', String(limit));

  return useInfiniteQuery<any, Error>({
    queryKey: [routes.patients.index, 'infinite', baseParams.toString()],
    initialPageParam: 1,
    queryFn: ({ pageParam }) => {
      const page = Number(pageParam) || 1;
      const requestParams = new URLSearchParams(baseParams.toString());
      requestParams.set('page', String(page));
      requestParams.set('limit', String(limit));
      if (page === 1) {
        requestParams.set('include_statistics', 'true');
      } else {
        requestParams.delete('include_statistics');
      }
      return client.patients.all(requestParams.toString());
    },
    getNextPageParam: (lastPage) => {
      const current =
        lastPage?.meta?.current_page ?? lastPage?.meta?.currentPage;
      const last = lastPage?.meta?.last_page ?? lastPage?.meta?.lastPage;
      if (typeof current === 'number' && typeof last === 'number') {
        return current < last ? current + 1 : undefined;
      }
      const rows = lastPage?.data?.length ?? 0;
      if (rows < limit) return undefined;
      return (Number(current) || 1) + 1;
    },
  });
}

export type PatientHistoryFilters = {
  /** Only the sessions this doctor delivered to the patient. */
  history_doctor_id?: number;
  history_date_from?: string;
  history_date_to?: string;
  history_session_status?: string;
};

/** Counters for the active filters, sent by GET /clients/{id}. Older backends don't send it. */
export type PatientHistorySummary = {
  reservations_count: number;
  sessions_count: number;
  completed_sessions_count: number;
  doctors_count: number;
  completed_doctors_count: number;
};

export function usePatient(
  id: string | number,
  enabled = true,
  historyFilters?: PatientHistoryFilters
) {
  return useQuery<any, Error>({
    // Without filters the key stays [index, id], as other callers (e.g. ZATCA popup) invalidate it.
    queryKey: historyFilters
      ? [routes.patients.index, id, historyFilters]
      : [routes.patients.index, id],
    queryFn: () => client.patients.findOne(Number(id), historyFilters),
    enabled: Boolean(id) && enabled,
    // Keep the profile mounted (and the active tab) while a history filter refetches.
    placeholderData: keepPreviousData,
  });
}

export type PatientDoctorRow = {
  doctor: { id: number; name: { ar?: string; en?: string } | null };
  completed_sessions: number;
  total_sessions: number;
  cancelled_sessions: number;
  reservations_count: number;
  last_session_date: string | null;
  link: string;
};

export type PatientDoctorsResponse = {
  data: PatientDoctorRow[];
  summary: {
    doctors_count: number;
    completed_doctors_count: number;
    completed_sessions_count: number;
    total_sessions_count: number;
  };
};

/** Doctors who delivered sessions to a patient, with completed counts per doctor. */
export function usePatientDoctors(
  id: string | number,
  enabled = true,
  dates?: { date_from?: string; date_to?: string }
) {
  return useQuery<PatientDoctorsResponse, Error>({
    queryKey: [routes.patients.index, id, 'doctors', dates ?? null],
    queryFn: () => client.patients.doctors(Number(id), dates),
    enabled: Boolean(id) && enabled,
    placeholderData: keepPreviousData,
  });
}

export const useCreatePatients = () => {

    const queryClient = useQueryClient();
    const { closeModal } = useModal();
  
    const {mutate, isPending} = useMutation({
      mutationFn: client.patients.create,
      onSuccess() {
        queryClient.invalidateQueries({queryKey: [routes.patients.index]})
        toast.success('patients created successfully')
        closeModal()
      },
      onError: (error: any) => {
        if (error?.response?.data?.existing_patient_id) {
          // Form surfaces "use existing patient" — avoid a second generic toast
          return;
        }
        toast.error(`Error ${error?.message}`)
      }
    })
  
    return { mutate, isPending}
  }

  export const useUpdatePatients = () => {
    const queryClient = useQueryClient();
    const { closeModal } = useModal();
  return useMutation({
      mutationFn: client.patients.update,
      onSuccess: () => {
        queryClient.invalidateQueries({queryKey: [routes.patients.index]})
        toast.success('patients updated successfully')
        closeModal()
      },
      onError: (error: any) => {
        if (error?.response?.data?.existing_patient_id) {
          // Form surfaces "use existing patient" — avoid a second generic toast
          return;
        }
        toast.error(`Error ${error?.message}`)
      }
    })
  }

  export type ClientFieldPatch = {
    id: number | string;
    nationality_id?: number;
    national_id?: string;
    national_id_type?: string | null;
  };

  export const useUpdateClientFields = () => {
    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: (input: ClientFieldPatch) => client.patients.updateFields(input),
      onSuccess: (_res, variables) => {
        queryClient.invalidateQueries({ queryKey: [routes.patients.index] });
        queryClient.invalidateQueries({
          queryKey: [routes.patients.index, variables.id],
        });
      },
      onError: (error) => {
        toast.error(error?.message || 'تعذر حفظ بيانات العميل');
      },
    });
  };


  export const useDeletePatients = () => {

    const queryClient = useQueryClient();
    return useMutation({
      mutationFn: client.patients.delete,
      onSuccess: () => queryClient.invalidateQueries({queryKey: [routes.patients.index]}),
      onError: (error) => {
        toast.error(`Error ${error?.message}`)
      }
    })
  }