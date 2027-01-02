import { HttpClient } from './request';
import request from './request';
import { CreateRuleInput, UserInput, Region, City, Retailer, Store, LoginInput, AuthResponse, Category, Journey, Products, stock, Target, Inquerie } from '@/types'
import { routes } from '@/config/routes';
import { CreateBrandInput } from '@/utils/validators/create-brand.schema ';
import { CreateToDoInput } from '@/utils/validators/create-todo.schema';
import { BrandFormInput } from '@/utils/validators/Brand-form.schema copy';
import type {
    BulkPersonalCouponRequest,
    BulkPersonalCouponSuccessResponse,
} from '@/types/bulk-personal-coupon';
import type {
    LaravelPaginator,
    SendWhatsAppMessageResult,
    WhatsAppChat,
    WhatsAppChatMessage,
    WhatsAppQrResponse,
    WhatsAppSessionStatus,
} from '@/types/whatsapp';
import type { DoctorsBulkPricePayload, DoctorsBulkPriceResponse } from '@/types/doctors-bulk-price';
import type {
    SendSupportMediaInput,
    SendSupportTextInput,
    SupportTicketsSettings,
} from '@/types/support-tickets';



///////////////////////////////////////////////////////////
//            ?? all HTTpClient in Project
///////////////////////////////////////////////////////////

class Client {

    auth = {
        login: (variables: LoginInput) => {
            return HttpClient.post<AuthResponse>(`/login`, variables);
        },
        logout: () => {
            return HttpClient.post<any>('/logout', {});
        },
    }

    roles = {
        all: (param: string) => HttpClient.get(`/roles?${param}`),
        create: (input: CreateRuleInput) => HttpClient.post(`/roles`, { name: input.name, permissions: input.permissions, "guard_name": "web" }),
        update: (input: { role_id: string, name: any, permissions: number[] }) => HttpClient.patch(`/roles/${input.role_id}`, { name: input.name, permissions: input.permissions, "guard_name": "web" }),
        delete: (input: { role_id: number[] }) => HttpClient.delete(`/roles/${input.role_id}`),
    }
    permissions = {
        all: (param: string) => HttpClient.get(`/permissions?${param}`),
        create: (input: any) => HttpClient.post(`/permissions`, input),
        update: (input: { role_id: string, name: any, guard_name: any }) => HttpClient.patch(`/permissions/${input.role_id}`, { name: input.name, guard_name: input.guard_name }),
        delete: (input: { role_id: number[] }) => HttpClient.delete(`/permissions/${input.role_id}`),
        findOne: (id: number) => HttpClient.get('/roles/edit', { role_id: id }),
    }
    nationalities = {
        all: (param: string) => HttpClient.get(`/nationalities?${param}`),
        create: (input: any) => HttpClient.post(`/nationalities`, input),
        update: (input: { role_id: string, name: any }) => HttpClient.patch(`/nationalities/${input.role_id}`, { name: input.name }),
        delete: (input: { role_id: number[] }) => HttpClient.delete(`/nationalities/${input.role_id}`),
    }
    brands = {
        all: () => HttpClient.get('/brands/index'),
        allAgin: (param: string) => HttpClient.get(`/brands/index?${param}`),
        create: (input: BrandFormInput) => HttpClient.post('/brands/store', input),
        delete: (input: { brand_id: number[] }) => HttpClient.post('/brands/delete', input),
        findOne: (id: number) => HttpClient.get('/brands/edit', { brand_id: id }),
        update: (input: { brand_id: string, name: string, image: any }) => HttpClient.post('/brands/update', input)
    }

    toDoList = {
        all: (param: string) => HttpClient.get(`review_points/index?${param}`),
        create: (input: CreateToDoInput) => HttpClient.post('/review_points/store', input),
        delete: (input: { point_id: number[] }) => HttpClient.post('/review_points/delete', input),
        findOne: (id: number) => HttpClient.get('/review_points/edit', { point_id: id }),
        update: (input: { title: string, description: string, point_id: string }) => HttpClient.post('/review_points/update', input)
    }

    users = {
        all: (param: string) => HttpClient.get(`${routes.users.index}?${param}`),
        findeOne: (id: string) => HttpClient.get(`${routes.users.index}/edit?user_id=${id}`),
        update: (input: UserInput) => HttpClient.patch(`${routes.users.index}/${input.user_id}`, input),
        create: (input: UserInput) => HttpClient.post(`${routes.users.index}`, input),
        delete: (input: { user_id: number[] }) => HttpClient.delete(`${routes.users.index}/${input.user_id}`)
    }

    regions = {
        all: (param: string) => HttpClient.get(`${routes.regions.index}/index?${param}`),
        create: (input: Region) => HttpClient.post(`${routes.regions.index}/store`, input),
        update: (input: Region) => HttpClient.post(`${routes.regions.index}/update`, input),
        delete: (input: { region_id: number[] }) => HttpClient.post(`${routes.regions.index}/delete`, input)
    }
    countries = {
        all: (param: string) => HttpClient.get(`${routes.countries.index}?${param}`),
        create: (input: any) => HttpClient.post(`${routes.countries.index}`, input),
        update: (input: any) => HttpClient.patch(`${routes.countries.index}/${input.country_id}`, input),
        delete: (input: { region_id: number[] }) => HttpClient.delete(`${routes.countries.index}/${input.region_id}`)
    }
    packages = {
        all: (param: string) => HttpClient.get(`${routes.packages.index}?${param}`),
        findOne: (id: number | string) => HttpClient.get(`${routes.packages.index}/${id}`),
        create: (input: any) => HttpClient.post(`${routes.packages.index}`, input),
        update: (input: any) => {
            const id = input.coupon_id ?? input.package_id ?? input.id;
            const { coupon_id, package_id, id: _id, ...body } = input;
            return HttpClient.patch(`${routes.packages.index}/${id}`, body);
        },
        delete: (input: { region_id?: number[]; id?: number | number[] }) => {
            const raw = input.region_id ?? input.id;
            return HttpClient.delete(`${routes.packages.index}/${raw}`);
        },
        faqs: {
            all: (packageId: number | string) =>
                HttpClient.get(`${routes.packages.index}/${packageId}/faqs`),
            create: (input: { packageId: number | string; body: any }) =>
                HttpClient.post(`${routes.packages.index}/${input.packageId}/faqs`, input.body),
            update: (input: {
                packageId: number | string;
                faqId: number | string;
                body: any;
            }) =>
                HttpClient.patch(
                    `${routes.packages.index}/${input.packageId}/faqs/${input.faqId}`,
                    input.body
                ),
            delete: (input: { packageId: number | string; faqId: number | string }) =>
                HttpClient.delete(
                    `${routes.packages.index}/${input.packageId}/faqs/${input.faqId}`
                ),
        },
        exportBlob: async (param: string) => {
            const res = await request.get(`${routes.packages.index}?${param}`, {
                responseType: 'blob',
            });
            return res;
        },
    }
    exercises = {
        filterOptions: () => HttpClient.get('/exercises-filter-options'),
        all: (param: string) => HttpClient.get(`/exercises?${param}`),
        rehabilitationReview: (param: string) =>
            HttpClient.get(`/exercises/rehabilitation/review?${param}`),
        rehabilitationCategories: () =>
            HttpClient.get('/exercises/rehabilitation-categories'),
        reviewRehabilitation: (input: {
            id: number;
            status: 'approved' | 'rejected';
            rehab_category_id?: number | null;
            difficulty?: 'beginner' | 'intermediate' | 'advanced' | null;
            clinical_notes?: string | null;
            contraindications?: string | null;
        }) => {
            const { id, ...body } = input;
            return HttpClient.patch(`/exercises/${id}/rehabilitation-review`, body);
        },
        findOne: (id: number) => HttpClient.get(`/exercises/${id}`),
        create: (input: unknown) => {
            if (input instanceof FormData) {
                return HttpClient.post('/exercises', input, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                });
            }
            return HttpClient.post('/exercises', input);
        },
        update: (input: { id: number; body: unknown }) => {
            if (input.body instanceof FormData) {
                return HttpClient.patch(`/exercises/${input.id}`, input.body, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                });
            }
            return HttpClient.patch(`/exercises/${input.id}`, input.body);
        },
        delete: (input: { id: number | number[] }) => {
            const id = Array.isArray(input.id) ? input.id[0] : input.id;
            return HttpClient.delete(`/exercises/${id}`);
        },
        import: (input: {
            source?: string | null;
            body_part?: string | null;
            limit?: number | null;
            skip_media?: boolean;
            fresh?: boolean;
            rehabilitation_only?: boolean;
        }) => HttpClient.post('/exercises/import', input),
    }
    exercisePrograms = {
        all: (param: string) => HttpClient.get(`/exercise-programs?${param}`),
        findOne: (id: number) => HttpClient.get(`/exercise-programs/${id}`),
        clients: (param: string) =>
            HttpClient.get(`/exercise-programs/clients?${param}`),
        sessions: (param: string) =>
            HttpClient.get(`/exercise-programs/sessions?${param}`),
        exercises: (param: string) =>
            HttpClient.get(`/exercise-programs/exercises?${param}`),
        create: (input: unknown) => HttpClient.post('/exercise-programs', input),
        update: (input: { id: number } & Record<string, unknown>) => {
            const { id, ...body } = input;
            return HttpClient.put(`/exercise-programs/${id}`, body);
        },
        send: (id: number) => HttpClient.post(`/exercise-programs/${id}/send`, {}),
    }
    customerSupport = {
        all: (param: string) => HttpClient.get(`${routes.customerSupport.index}?${param}`),
        findOne: (id: number | string) =>
            HttpClient.get(`${routes.customerSupport.index}/${id}`),
        create: (input: any) => HttpClient.post(`${routes.customerSupport.index}`, input),
        update: (input: any) => HttpClient.patch(`${routes.customerSupport.index}/${input.lead_id}`, input),
        delete: (input: { region_id: number[] }) => HttpClient.delete(`${routes.customerSupport.index}/${input.region_id}`),
        downloadSampleSheet: () => HttpClient.get('/customer-supports/download-sample-sheet'),
        import: (file: FormData) => HttpClient.post('/customer-supports/import', file, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        }),
        sendWhatsApp: (input: { status: string; message: string }) => HttpClient.post('/customer-supports/send-whatsapp', input),
        assignableUsers: (param = '') =>
            HttpClient.get(
                `${routes.customerSupport.index}/assignable-users${param ? `?${param}` : ''}`
            ),
        assign: (input: {
            id: string | number;
            assigned_to_id: number | null;
            note?: string;
        }) => {
            const { id, ...body } = input;
            return HttpClient.post(`${routes.customerSupport.index}/${id}/assign`, body);
        },
        bulkAssign: (input: {
            lead_ids: number[];
            assigned_to_id: number | null;
            note?: string;
        }) => HttpClient.post(`${routes.customerSupport.index}/bulk-assign`, input),
    }
    customerLookup = {
        search: (q: string) => HttpClient.get(routes.customerLookup.index, { q }),
        phone: (params: Record<string, string | string[]>) =>
            HttpClient.get(`${routes.customerLookup.index}/phone`, params),
    }
    leadsQualifications = {
        all: (param?: string) =>
            HttpClient.get(`${routes.leadsQualifications.index}${param ? `?${param}` : ''}`),
        get: (id: number) => HttpClient.get(`${routes.leadsQualifications.index}/${id}`),
        getByCustomerSupport: (customerSupportId: number) =>
            HttpClient.get(
                `${routes.leadsQualifications.index}/by-customer-support/${customerSupportId}`
            ),
        create: (input: any) => HttpClient.post(`${routes.leadsQualifications.index}`, input),
        update: (input: any) =>
            HttpClient.patch(`${routes.leadsQualifications.index}/${input.id}`, input),
        delete: (id: number) => HttpClient.delete(`${routes.leadsQualifications.index}/${id}`),
    }
    addresses = {
        all: (param: string) => HttpClient.get(`${routes.addresses.index}?${param}`),
        create: (input: any) => HttpClient.post(`${routes.addresses.index}`, input),
        update: (input: any) => HttpClient.patch(`${routes.addresses.index}/${input.id}`, input),
        delete: (input: { region_id: number[] }) => HttpClient.delete(`${routes.addresses.index}/${input.region_id}`)
    }
    blog = {
        all: (param: string) => HttpClient.get(`${`/news`}?${param}`),
        findOne: (id: string | number) => HttpClient.get(`${`/news`}/${id}`),
        create: (input: any) => HttpClient.post(`${`/news`}`, input),
        update: (input: any) => {
            const { id, ...body } = input;
            return HttpClient.patch(`${`/news`}/${id}`, body);
        },
        delete: (input: { region_id: number[] }) => HttpClient.delete(`${`/news`}/${input.region_id}`)
    }
    invoices = {
        all: (param: string) => HttpClient.get(`${`/invoices`}?${param}`),
        findOne: (id: number | string) => HttpClient.get(`${`/invoices`}/${id}`),
        create: (input: any) => HttpClient.post(`${`/invoices`}`, input),
        update: (input: any) => HttpClient.patch(`${`/invoices`}/${input.id}`, input),
        delete: (input: { region_id: number[] }) => HttpClient.delete(`${`/invoices`}/${input.region_id}`)
    }
    zatca = {
        list: (param: string) => HttpClient.get(`/zatca/invoices?${param}`),
        get: (id: number | string) => HttpClient.get(`/zatca/invoices/${id}`),
        submissions: (id: number | string, param = '') =>
            HttpClient.get(`/zatca/invoices/${id}/submissions${param ? `?${param}` : ''}`),
        xml: (id: number | string, kind: string, download?: boolean) =>
            HttpClient.get(
                `/zatca/invoices/${id}/xml/${kind}${download ? '?download=1' : ''}`
            ),
        qr: (id: number | string) => HttpClient.get(`/zatca/invoices/${id}/qr`),
        export: (param: string) => HttpClient.get(`/zatca/invoices/export?${param}`),
        submit: (id: number | string, data: unknown) =>
            HttpClient.post(`/zatca/invoices/${id}/submit`, data),
        retry: (id: number | string, data: unknown) =>
            HttpClient.post(`/zatca/invoices/${id}/retry`, data),
        revalidate: (id: number | string) => HttpClient.post(`/zatca/invoices/${id}/revalidate`),
        issue: (id: number | string, data: unknown) =>
            HttpClient.post(`/invoices/${id}/issue`, data),
        cancel: (id: number | string) => HttpClient.post(`/invoices/${id}/cancel`),
        creditNote: (id: number | string, data: unknown) =>
            HttpClient.post(`/invoices/${id}/credit-note`, data),
        debitNote: (id: number | string, data: unknown) =>
            HttpClient.post(`/invoices/${id}/debit-note`, data),
        pdfBlob: async (id: number | string) => {
            const res = await request.get(`/zatca/invoices/${id}/pdf`, {
                responseType: 'blob',
            });
            return res.data as Blob;
        },
    }
    invoiceDetails = {
        delete: (id: string | number) => HttpClient.delete(`/invoice-details/${id}`),
    }
    customers = {
        lookup: (param: string) => HttpClient.get(`/customers/lookup?${param}`),
    }
    patients = {
        all: (param: string) => HttpClient.get(`${routes.patients.index}?${param}`),
        findOne: (
            id: number,
            params?: {
                history_doctor_id?: number;
                history_date_from?: string;
                history_date_to?: string;
                history_session_status?: string;
            }
        ) => HttpClient.get(`${routes.patients.index}/${id}`, params),
        doctors: (id: number, params?: { date_from?: string; date_to?: string }) =>
            HttpClient.get<any>(`${routes.patients.index}/${id}/doctors`, params),
        create: (input: any) => HttpClient.post(`${routes.patients.index}`, input),
        update: (input: any) => HttpClient.patch(`${routes.patients.index}/${input.lead_id}`, input),
        updateFields: (input: {
            id: number | string;
            nationality_id?: number;
            national_id?: string;
            national_id_type?: string | null;
        }) => {
            const { id, ...fields } = input;
            return HttpClient.put(`${routes.patients.index}/${id}`, fields);
        },
        delete: (input: { region_id: number[] }) => HttpClient.delete(`${routes.patients.index}/${input.region_id}`)
    }
    doctors = {
        all: (param: string) => HttpClient.get(`${routes.doctors.index}?${param}`),
        findOne: (
            id: number,
            params?: {
                history_date_from?: string;
                history_date_to?: string;
                history_client_id?: number;
                history_session_status?: string;
            }
        ) => HttpClient.get(`${routes.doctors.index}/${id}`, params),
        patients: (id: number, params?: Record<string, unknown>) =>
            HttpClient.get<any>(`${routes.doctors.index}/${id}/patients`, params),
        create: (input: any) => HttpClient.post(`${routes.doctors.index}`, input),
        update: (input: any) => HttpClient.patch(`${routes.doctors.index}/${input.doctor_id}`, input),
        delete: (input: { doctor_id: number[] }) => HttpClient.delete(`${routes.doctors.index}/${input.doctor_id}`),
        bulkPrice: (input: DoctorsBulkPricePayload) =>
            HttpClient.post<DoctorsBulkPriceResponse>(`${routes.doctors.index}/bulk-price`, input),
    }
    doctorTargets = {
        all: (param: string) => HttpClient.get(`/doctor-targets?${param}`),
        findOne: (id: number | string) => HttpClient.get(`/doctor-targets/${id}`),
        create: (input: {
            doctor_ids: number[];
            start_date: string;
            end_date: string;
            required_sessions: number;
            incentive_amount: number;
            notes?: string | null;
        }) => HttpClient.post('/doctor-targets', input),
        update: (input: {
            id: number | string;
            start_date?: string;
            end_date?: string;
            required_sessions?: number;
            incentive_amount?: number;
            notes?: string | null;
        }) => {
            const { id, ...payload } = input;
            return HttpClient.patch(`/doctor-targets/${id}`, payload);
        },
        activate: (id: number | string) => HttpClient.post(`/doctor-targets/${id}/activate`),
        retarget: (input: {
            id: number | string;
            start_date: string;
            end_date: string;
        }) => {
            const { id, ...payload } = input;
            return HttpClient.post(`/doctor-targets/${id}/retarget`, payload);
        },
        adjust: (input: {
            id: number | string;
            completed_sessions: number;
            reason: string;
        }) => {
            const { id, ...payload } = input;
            return HttpClient.post(`/doctor-targets/${id}/adjust`, payload);
        },
        preview: (id: number | string) => HttpClient.get(`/doctor-targets/${id}/preview`),
        approve: (input: { id: number | string; approval_note?: string }) => {
            const { id, approval_note } = input;
            return HttpClient.post(`/doctor-targets/${id}/approve`, {
                ...(approval_note ? { approval_note } : {}),
            });
        },
        timeline: (id: number | string) => HttpClient.get(`/doctor-targets/${id}/timeline`),
        dashboard: () => HttpClient.get('/doctor-targets/dashboard'),
        reportsBlob: async (param: string) => {
            const res = await request.get(`/doctor-targets/reports?${param}`, {
                responseType: 'blob',
            });
            return res.data as Blob;
        },
    }
    withdrawals = {
        all: (param: string) => HttpClient.get(`/withdrawal-requests?${param}`),
        approve: (id: number | string) =>
            HttpClient.post(`/withdrawal-requests/${id}/approve`),
        reject: (input: { id: number | string; rejection_reason: string }) => {
            const { id, rejection_reason } = input;
            return HttpClient.post(`/withdrawal-requests/${id}/reject`, {
                rejection_reason,
            });
        },
    }
    wallet = {
        summary: (owner: 'doctors' | 'clients', id: number | string) =>
            HttpClient.get(`/${owner}/${id}/wallet`),
        transactions: (owner: 'doctors' | 'clients', id: number | string, params: Record<string, any>) =>
            HttpClient.get(`/${owner}/${id}/wallet/transactions`, params),
        adjust: async (input: {
            owner: 'doctors' | 'clients';
            id: number | string;
            kind: 'deposit' | 'withdraw';
            amount: number;
            reason: string;
            idempotency_key: string;
        }) => {
            const { owner, id, kind, ...body } = input;
            const res = await HttpClient.post(`/${owner}/${id}/wallet/${kind}`, body);
            return res.data;
        },
    }
    groups = {
        all: (param: string) => HttpClient.get(`${routes.groups.index}?${param}`),
        findOne: (id: number) => HttpClient.get(`${routes.groups.index}/${id}`),
        create: (input: any) => HttpClient.post(`${routes.groups.index}`, input),
        update: (input: { group_id: number; name?: string; doctor_ids?: number[] }) => {
            const { group_id, ...payload } = input;
            return HttpClient.patch(`${routes.groups.index}/${group_id}`, payload);
        },
        delete: (input: { group_id: number }) => HttpClient.delete(`${routes.groups.index}/${input.group_id}`),
    }
    reservations = {
        all: (param: string) => HttpClient.get(`${routes.reservations.index}?${param}`),
        findOne: (id: number) => HttpClient.get(`${routes.reservations.index}/${id}`),
        calendar: (params?: Record<string, string | number | undefined>) =>
            HttpClient.get('/reservations-calendar', params),
        create: (input: any) => HttpClient.post(`${routes.reservations.index}`, input),
        update: (input: any) => HttpClient.patch(`${routes.reservations.index}/${input.reservation_id}`, input),
        delete: (input: { reservation_id: number[] }) => HttpClient.delete(`${routes.reservations.index}/${input.reservation_id}`),
        downloadSampleSheet: () => HttpClient.get('/reservations-sample-sheet'),
        import: (file: FormData) => HttpClient.post('/reservations/import', file, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        }),
        createPaymentWhatsapp: (input: { reservation_id: number }) => HttpClient.post('/reservations/create-payment-whatsapp', input),
        sendInvoiceWhatsapp: (reservationId: number) =>
            HttpClient.post(`/reservations/${reservationId}/send-invoice-whatsapp`),
        updateStatus: (input: {
            reservation_id: number;
            status: number;
            paid?: boolean;
            notes?: string;
            status_reason?: string;
        }) =>
            HttpClient.patch(`${routes.reservations.index}/${input.reservation_id}/status`, {
                status: input.status,
                ...(input.paid !== undefined && { paid: input.paid }),
                ...(input.notes !== undefined && { notes: input.notes }),
                ...(input.status_reason !== undefined && {
                    status_reason: input.status_reason,
                }),
            }),
        inviteDoctors: (input: { reservation_id: number; doctor_ids: number[] }) => HttpClient.post(`${routes.reservations.index}/invite-doctors/${input.reservation_id}`, { doctor_ids: input.doctor_ids }),
    };
    coupons = {
        all: (param: string) => HttpClient.get(`${routes.coupons.index}?${param}`),
        show: (couponId: string) => HttpClient.get(`${routes.coupons.index}/${couponId}`),
        create: (input: any) => HttpClient.post(`${routes.coupons.index}`, input),
        update: (input: any) => {
            const { coupon_id, ...body } = input;
            return HttpClient.patch(`${routes.coupons.index}/${coupon_id}`, body);
        },
        delete: (input: { coupon_id: string | string[] }) => {
            const id = Array.isArray(input.coupon_id) ? input.coupon_id[0] : input.coupon_id;
            return HttpClient.delete(`${routes.coupons.index}/${id}`);
        },
        bulkPersonal: async (input: BulkPersonalCouponRequest) => {
            const response = await HttpClient.post<BulkPersonalCouponSuccessResponse>(
                `${routes.coupons.index}/bulk-personal`,
                input
            );
            return response.data;
        },
    }

    cities = {
        all: (param: string) => HttpClient.get(`${routes.cities.index}?${param}`),
        create: (input: any) => HttpClient.post(`${routes.cities.index}`, input),
        update: (input: any) => HttpClient.patch(`${routes.cities.index}/${input.city_id}`, input),
        delete: (input: { city_id: number[] }) => HttpClient.delete(`${routes.cities.index}/${input.city_id}`)
    }
    centers = {
        all: (param: string) => HttpClient.get(`${routes.centers.index}?${param}`),
        create: (input: any) => HttpClient.post(`${routes.centers.index}`, input),
        update: (input: any) => HttpClient.put(`${routes.centers.index}/${input.id}`, input),
        delete: (input: { id: number }) => HttpClient.delete(`${routes.centers.index}/${input.id}`),
        findOne: (id: number) => HttpClient.get(`${routes.centers.index}/${id}`),
        servicePrices: (centerId: number) =>
            HttpClient.get(`${routes.centers.index}/${centerId}/category-prices`),
        upsertServicePrice: (centerId: number, input: any) =>
            HttpClient.post(`${routes.centers.index}/${centerId}/category-prices`, input),
        deleteServicePrice: (centerId: number, priceId: number) =>
            HttpClient.delete(`${routes.centers.index}/${centerId}/category-prices/${priceId}`),
        b2bContext: (centerId: number, serviceId: number | string) =>
            HttpClient.get(
                `${routes.centers.index}/${centerId}/b2b-context?service_id=${serviceId}`
            ),
        /* ---- phase 3: statement of account / receipts ---- */
        statement: (centerId: number, param: string) =>
            HttpClient.get(`${routes.centers.index}/${centerId}/statement?${param}`),
        statementPdfBlob: async (centerId: number, param: string) => {
            const res = await request.get(
                `${routes.centers.index}/${centerId}/statement/pdf?${param}`,
                {
                    responseType: 'blob',
                }
            );
            return res.data as Blob;
        },
        statementSendPreview: (centerId: number, param: string) =>
            HttpClient.get(
                `${routes.centers.index}/${centerId}/statement/send-preview?${param}`
            ),
        statementSend: (
            centerId: number,
            input: { to: string; from: string; to_date: string }
        ) => HttpClient.post(`${routes.centers.index}/${centerId}/statement/send`, input),
        accountSummary: (centerId: number) =>
            HttpClient.get(`${routes.centers.index}/${centerId}/account-summary`),
        receipts: (centerId: number, param: string) =>
            HttpClient.get(`${routes.centers.index}/${centerId}/receipts?${param}`),
        createReceipt: (centerId: number, formData: FormData) =>
            HttpClient.post(`${routes.centers.index}/${centerId}/receipts`, formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            }),
        allocateReceipt: (
            receiptId: number | string,
            input: { allocations: { invoice_id: number; amount: number | string }[] }
        ) => HttpClient.post(`/receipts/${receiptId}/allocate`, input),
        voidReceipt: (receiptId: number | string, input: { reason: string }) =>
            HttpClient.post(`/receipts/${receiptId}/void`, input),
    }
    b2b = {
        createReservation: (input: any) => HttpClient.post(`/b2b/reservations`, input),
        sessions: (param: string) => HttpClient.get(`/b2b/sessions?${param}`),
        verifySession: (reservationDateId: number) =>
            HttpClient.post(`/b2b/sessions/${reservationDateId}/verify`, {}),
        unverifySession: (reservationDateId: number) =>
            HttpClient.post(`/b2b/sessions/${reservationDateId}/unverify`, {}),
        verifyBulk: (ids: number[]) =>
            HttpClient.post(`/b2b/sessions/verify-bulk`, { ids }),
        invoices: (param: string) => HttpClient.get(`/b2b/invoices?${param}`),
        invoice: (id: number | string) => HttpClient.get(`/b2b/invoices/${id}`),
        previewInvoices: (input: any) =>
            HttpClient.post(`/b2b/invoices/preview`, input),
        issueInvoices: (input: any) => HttpClient.post(`/b2b/invoices`, input),
        retryInvoice: (id: number | string) =>
            HttpClient.post(`/b2b/invoices/${id}/retry`, {}),
        creditNote: (id: number | string, input: any) =>
            HttpClient.post(`/b2b/invoices/${id}/credit-note`, input),
        debitNote: (id: number | string, input: any) =>
            HttpClient.post(`/b2b/invoices/${id}/debit-note`, input),
        sendPreview: (id: number | string) =>
            HttpClient.get(`/b2b/invoices/${id}/send-preview`),
        send: (id: number | string, input: { to: string }) =>
            HttpClient.post(`/b2b/invoices/${id}/send`, input),
        invoicePdfBlob: async (id: number | string) => {
            const res = await request.get(`/b2b/invoices/${id}/pdf`, {
                responseType: 'blob',
            });
            return res.data as Blob;
        },
        invoiceXmlBlob: async (id: number | string) => {
            const res = await request.get(`/b2b/invoices/${id}/xml`, {
                responseType: 'blob',
            });
            return res.data as Blob;
        },
    }
    states = {
        all: (param: string) => HttpClient.get(`${routes.states.index}?${param}`),
        create: (input: any) => HttpClient.post(`${routes.states.index}`, input),
        update: (input: any) => HttpClient.patch(`${routes.states.index}/${input.id}`, input),
        delete: (input: { city_id: number[] }) => HttpClient.delete(`${routes.states.index}/${input.city_id}`)
    }
    services = {
        all: (param: string) => HttpClient.get(`${routes.services.index}?${param}`),
        findOne: (id: string | number) => HttpClient.get(`${routes.services.index}/${id}`),
        create: (input: any) => HttpClient.post(`${routes.services.index}`, input),
        update: (input: any) => {
            const { service_id, id, ...body } = input;
            return HttpClient.patch(`${routes.services.index}/${service_id ?? id}`, body);
        },
        delete: (input: { city_id: number[] }) => HttpClient.delete(`${routes.services.index}/${input.city_id}`)
    }

    retailers = {
        all: (param: string) => HttpClient.get(`${routes.retailers.index}/index?${param}`),
        create: (input: Retailer) => HttpClient.post(`${routes.retailers.index}/store`, input),
        update: (input: Retailer) => HttpClient.post(`${routes.retailers.index}/update`, input),
        delete: (input: { retailer_id: number[] }) => HttpClient.post(`${routes.retailers.index}/delete`, input)
    }

    stores = {
        all: (param: string) => HttpClient.get(`${routes.stores.index}/index?${param}`),
        create: (input: Store) => HttpClient.post(`${routes.stores.index}/store`, input),
        update: (input: Store) => HttpClient.post(`${routes.stores.index}/update`, input),
        delete: (input: { store_id: number[] }) => HttpClient.post(`${routes.stores.index}/delete`, input)
    }
    features_categories = {
        all: (param: string) => HttpClient.get(`${routes.features_categories.index}/index?${param}`),
        create: (input: { name: string, is_active: number, BG_id: string, VCP_id: string, BU_id: string }) => HttpClient.post(`${routes.features_categories.index}/store`, input),
        update: (input: { name: string, is_active: number, category_id: any, BG_id: string, VCP_id: string, BU_id: string }) => HttpClient.post(`${routes.features_categories.index}/update`, input),
        delete: (input: { category_id: number[] }) => HttpClient.post(`${routes.features_categories.index}/delete`, input)
    }
    features = {
        all: (param: string) => HttpClient.get(`${routes.features.index}/index?${param}`),
        getCategories: () => HttpClient.get(`${routes.features.index}/create`),
        create: (input: { name: string, is_active: number, category_id: number[] }) => HttpClient.post(`${routes.features.index}/store`, input),
        update: (input: { name: string, is_active: number, category_id: any, feature_id: number }) => HttpClient.post(`${routes.features.index}/update`, input),
        delete: (input: { feature_id: number[] }) => HttpClient.post(`${routes.features.index}/delete`, input)
    }
    // categories = {
    //     all: () => HttpClient.get(`${routes.categories.index}/index`),
    //     allParent: () => HttpClient.get(`${routes.categories.index}/create`),
    //     create: (input: Category) => HttpClient.post(`${routes.categories.index}/store`, input),
    //     update: (input : Category) => HttpClient.post(`${routes.categories.index}/update`, input) ,
    //     delete: (input: {category_id: number[]}) => HttpClient.post(`${routes.categories.index}/delete`, input)
    // }

    mainCategories = {
        all: (param: string) => HttpClient.get(`/categories?${param}`),
        findOne: (id: string | number) => HttpClient.get(`/categories/${id}`),
        create: (input: any) => HttpClient.post(`/categories`, input),
        update: (input: any) => {
            const { role_id, id, ...body } = input;
            return HttpClient.patch(`/categories/${id ?? role_id}`, body);
        },
        delete: (input: { role_id: number[] }) => HttpClient.delete(`/categories/${input.role_id}`),
    }
    journeys = {
        all: (param: string) => HttpClient.get(`${routes.journeys.index}/index?${param}`),
        findAllData: () => HttpClient.get(`${routes.journeys.index}/create`),
        findOne: (id: string) => HttpClient.get(`${routes.journeys.index}/edit?journey_id=${id}`),
        create: (input: Journey) => HttpClient.post(`${routes.journeys.index}/store`, input),
        update: (input: Journey) => HttpClient.post(`${routes.journeys.index}/update`, input),
        delete: (input: { journey_id: number[] }) => HttpClient.post(`${routes.journeys.index}/delete`, input)
    }
    inquerie = {
        all: (param: string) => HttpClient.get(`${routes.inquiries.index}/index?${param}`),
        update: (input: Inquerie) => HttpClient.post(`${routes.inquiries.index}/update`, input),
        findOne: (id: number) => HttpClient.get(`${routes.inquiries.index}/edit?inquiry_id=${id}`),
        // findAllData: () => HttpClient.get(`${routes.journeys.index}/create`),
        // create: (input: Journey) => HttpClient.post(`${routes.journeys.index}/store`, input),
        // delete: (input: {journey_id: number[]}) => HttpClient.post(`${routes.journeys.index}/delete`, input)
    }

    products = {
        all: (param: string) => HttpClient.get(`${routes.products.index}/index?${param}`),
        findAllData: () => HttpClient.get(`${routes.products.index}/create`),
        findSpacifcData: (id: number) => HttpClient.get(`/features?BU_id=${id}`),
        create: (input: Products) => HttpClient.post(`${routes.products.index}/store`, input),
        update: (input: Products) => HttpClient.post(`${routes.products.index}/update`, input),
        delete: (input: { product_id: number[] }) => HttpClient.post(`${routes.products.index}/delete`, input)
    }
    contracts = {
        all: (param: string) => HttpClient.get(`/contracts?${param}`),
        findOne: (id: number) => HttpClient.get(`/contracts/${id}`),
        create: (input: any) => HttpClient.post('/contracts', input),
        update: (input: any) => HttpClient.patch(`/contracts/${input.id}`, input),
        updateNotes: (input: { id: number; sales_rep_notes?: string; requirements?: string }) =>
            HttpClient.patch(`/contracts/${input.id}/notes`, {
                sales_rep_notes: input.sales_rep_notes,
                requirements: input.requirements,
            }),
        addCommunication: (input: { id: number; communication_date: string }) =>
            HttpClient.post(`/contracts/${input.id}/communication`, {
                communication_date: input.communication_date,
            }),
        listAttachments: (id: number) => HttpClient.get(`/contracts/${id}/attachments`),
        uploadAttachments: (input: { id: number; formData: FormData }) =>
            HttpClient.post(`/contracts/${input.id}/attachments`, input.formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            }),
        deleteAttachment: (input: { id: number; attachmentId: number }) =>
            HttpClient.delete(`/contracts/${input.id}/attachments/${input.attachmentId}`),
        delete: (input: { contract_id: number[] }) => {
            const promises = input.contract_id.map(id => HttpClient.delete(`/contracts/${id}`));
            return Promise.all(promises);
        }
    }
    notifications = {
        sendGlobal: async (input: unknown) => {
            const response = await HttpClient.post(`${routes.notifications.index}/send-global`, input);
            return response.data;
        },
        sendToClients: async (input: unknown) => {
            const response = await HttpClient.post(`${routes.notifications.index}/send-to-clients`, input);
            return response.data;
        },
        sendToDoctors: async (input: unknown) => {
            const response = await HttpClient.post(`${routes.notifications.index}/send-to-doctors`, input);
            return response.data;
        },
        sendToGuests: async (input: unknown) => {
            const response = await HttpClient.post(`${routes.notifications.index}/send-to-guests`, input);
            return response.data;
        },
        sendToSpecific: async (input: unknown) => {
            const response = await HttpClient.post(`${routes.notifications.index}/send-to-specific`, input);
            return response.data;
        },
        scheduled: {
            all: (param: string) =>
                HttpClient.get(`${routes.notifications.index}/scheduled?${param}`),
            findOne: (id: number) =>
                HttpClient.get(`${routes.notifications.index}/scheduled/${id}`),
            create: async (input: unknown) => {
                const response = await HttpClient.post(`${routes.notifications.index}/scheduled`, input);
                return response.data;
            },
            update: (id: number, input: unknown) =>
                HttpClient.put(`${routes.notifications.index}/scheduled/${id}`, input),
            cancel: (id: number) =>
                HttpClient.delete(`${routes.notifications.index}/scheduled/${id}`),
        },
        sent: {
            filterOptions: () =>
                HttpClient.get(`${routes.notifications.index}/sent/filter-options`),
            all: (param: string) =>
                HttpClient.get(`${routes.notifications.index}/sent?${param}`),
            findOne: (id: number) =>
                HttpClient.get(`${routes.notifications.index}/sent/${id}`),
            recipients: (id: number, param = '') =>
                HttpClient.get(
                    `${routes.notifications.index}/sent/${id}/recipients${param ? `?${param}` : ''}`
                ),
        },
    }

    dashboardNotifications = {
        all: (param = '') =>
            HttpClient.get(`/dashboard-notifications${param ? `?${param}` : ''}`),
        unreadCount: () =>
            HttpClient.get(`/dashboard-notifications/unread-count`),
        markAllAsRead: () =>
            HttpClient.post(`/dashboard-notifications/mark-all-as-read`, {}),
        markAsRead: (id: string) =>
            HttpClient.post(`/dashboard-notifications/${id}/mark-as-read`, {}),
    }

    pushTokens = {
        register: (input: { platform?: 'web'; token: string; user_agent?: string }) =>
            HttpClient.post(`/push-tokens`, { platform: 'web', ...input }),
        revoke: (input: { token: string }) =>
            HttpClient.delete(`/push-tokens`, input),
    }

    checkin = {
        all: (options: any) => HttpClient.get(`${routes.chickIn.index}?${options}`),
        findOne: (id: number) => HttpClient.get(`specific_check_in_out?id=${id}`),
    }

    stock = {
        all: (params: string) => HttpClient.get(`${routes.stock.index}/index?${params}`),
        findAll: () => HttpClient.get(`${routes.stock.index}/create`),
        create: (input: stock) => HttpClient.post(`${routes.stock.index}/store`, input),
        update: (input: stock) => HttpClient.post(`${routes.stock.index}/update`, input),
    }

    setting = {
        reportFilter: () => HttpClient.get('/filter_request'),
        allUsersActive: (role: string) => HttpClient.get(`/get_users_with_role?role=${role}`),
        allUsersByRole: (role: string[]) => HttpClient.post(`/get_users_with_role`, { "role": role }),
        allRoles: () => HttpClient.get(`/roles/index`),
        locations: (params: string) => HttpClient.get(`/google_map_request?${params}`)
    }

    stockPrcess = {
        all: (params: string) => HttpClient.get(`${routes.stockPrcess.index}/index?${params}`),
        findOne: (id: number) => HttpClient.get(`${routes.stockPrcess.index}/view?process_id=${id}`)
    }

    sales = {
        all: (params: string) => HttpClient.get(`${routes.sales.index}/index?${params}`)
    }

    benchmark = {
        all: (params: string) => HttpClient.get(`${routes.benchmark.index}?${params}`),
        findOne: (id: number) => HttpClient.get(`/specific_benchmark_report?id=${id}`)
    }

    launchedModel = {
        all: (params: string) => HttpClient.get(`${routes.launchedModel.index}?${params}`),
        findOne: (id: number) => HttpClient.get(`/specific_launched_models_report?id=${id}`)
    }

    instore = {
        all: (params: string) => HttpClient.get(`/InstorePromotion_report?${params}`),
        findOne: (id: number) => HttpClient.get(`/specific_InstorePromotion_report?id=${id}`)
    }
    logRequest = {
        all: (params: string) => HttpClient.get(`${routes.logRequest.index}/index?${params}`),
        findOne: (id: number) => HttpClient.get(`/log_requests/view?log_id=${id}`)
    }
    activityLogs = {
        all: (params: string) => HttpClient.get(`${routes.activityLogs.index}?${params}`),
        findOne: (id: number) => HttpClient.get(`${routes.activityLogs.index}/${id}`),
        filterOptions: () => HttpClient.get(`${routes.activityLogs.index}/filter-options`),
    }
    otpCodes = {
        all: (params: string) => HttpClient.get(`${routes.otpCodes.index}?${params}`),
        update: (input: {
            type: 'client' | 'doctor';
            id: number;
            otp?: string | null;
            otp_expires_at?: string | null;
        }) => {
            const { type, id, ...body } = input;
            return HttpClient.put(`${routes.otpCodes.index}/${type}/${id}`, body);
        },
        extendExpiration: async (input: { type: 'client' | 'doctor'; id: number }) => {
            // HttpClient.post returns the full axios response; unwrap to API body.
            const response = await HttpClient.post(
                `${routes.otpCodes.index}/${input.type}/${input.id}/extend-expiration`,
                {}
            );
            return (response as any)?.data ?? response;
        },
    }
    userActivityReports = {
        all: (params: string) => HttpClient.get(`${routes.userActivityReports.index}?${params}`),
        findOne: (userId: number, params: string) =>
            HttpClient.get(`${routes.userActivityReports.detail(userId)}?${params}`),
        filterOptions: () => HttpClient.get(`${routes.userActivityReports.index}/filter-options`),
        export: (params: string) =>
            HttpClient.get(`${routes.userActivityReports.index}?export=true&${params}`),
    }
    doctorActivityReports = {
        all: (params: string) => HttpClient.get(`${routes.doctorActivityReports.index}?${params}`),
        findOne: (doctorId: number, params: string) =>
            HttpClient.get(`${routes.doctorActivityReports.detail(doctorId)}?${params}`),
        filterOptions: () => HttpClient.get(`${routes.doctorActivityReports.index}/filter-options`),
        export: (params: string) =>
            HttpClient.get(`${routes.doctorActivityReports.index}?export=true&${params}`),
    }
    sampling = {
        all: (params: string) => HttpClient.get(`/Sampling_report?${params}`),
        findOne: (id: number) => HttpClient.get(`/specific_Sampling_report?id=${id}`)
    }

    salesChart = {
        all: (type: string, params: string) => HttpClient.get(`${routes.salesChart.index}?chart_type=${type}&${params}`)
    }

    newInstalledPOSM = {
        all: (params: string) => HttpClient.get(`${routes.newInstalledPOSM.index}?${params}`),
        findOne: (id: number) => HttpClient.get(`/specific_NewInstalledPOSM_report?id=${id}`)
    }
    newInstalledSoftPOSM = {
        all: (params: string) => HttpClient.get(`${routes.newInstalledSoftPOSM.index}?${params}`),
        findOne: (id: number) => HttpClient.get(`/specific_NewInstalledSoftPOSM_report?id=${id}`)
    }

    targets = {
        all: (param: string) => HttpClient.get(`${routes.targets.index}/index?${param}`),
        findAll: () => HttpClient.get(`${routes.targets.index}/create`),
        create: (input: Target) => HttpClient.post(`${routes.targets.index}/store`, input),
        update: (input: Target) => HttpClient.post(`${routes.targets.index}/update`, input),
        delete: (input: { target_id: number[] }) => HttpClient.post(`${routes.targets.index}/delete`, input)
    }

    salesTargetChart = {
        all: (type: string, params: string) => HttpClient.get(`${routes.salesTargetChart.index}?chart_type=${type}&${params}`)
    }

    salesTargetTable = {
        all: (type: string, params: string) => HttpClient.get(`${routes.salesTargetTable.index}?${params}`)
    }

    pages = {
        all: (param: string) => HttpClient.get(`${routes.pages.index}/${param}`),
        sections: (param: string) =>
            HttpClient.get(`${routes.sections.index}/${param}`),
        postes: (param: string) =>
            HttpClient.get(`${routes.posts.index}?section_id=${param}`),
        spacificPage: (param: string) =>
            HttpClient.get(`${routes.pages.index}/${param}`),
        update: (input: {
            title: {};
            description?: {};
            attachment: any;
            section_id: string;
            id: number;
            additional?: {};
            children?: any;
            // value:number;
        }) => HttpClient.put(`/posts/${input.id}`, input),
        updatePage: (input: {
            title: {};
            description?: {};
            attachment: any;
            section_id: string;
            id: number;
            additional?: {};
            children?: any;
            // value:number;
        }) => HttpClient.put(`/pages/${input.id}`, input),
        edit: (input: { section_id: string; page_id: number; active: number; priority: number; title: { en: string; ar: string } }) =>
            HttpClient.put(`/sections/${input.section_id}`, input),

        // allAgin: (param:string) => HttpClient.get(`/brands/index?${param}`),
        // create: (input: BrandFormInput) => HttpClient.post('/brands/store', input),
        // delete: (input: {brand_id: number[]}) => HttpClient.post('/brands/delete', input),
        // findOne: (id: number) => HttpClient.get('/brands/edit', {brand_id: id}),
        // update: (input: {brand_id: string ,name: string,image:any}) => HttpClient.post('/brands/update', input)
    };


    attachmentsService = {
        all: (id: string) => HttpClient.get(`/service_page/${id}`),
        sections: (id: string) =>
            HttpClient.get(`/service_page/${id}`),
        postes: (id: string) =>
            HttpClient.get(`/service_page/${id}`),
        spacificPage: (id: string) =>
            HttpClient.get(`/service_page/${id}`),
        update: (input: {
            title: {};
            description?: {};
            attachment: any;
            section_id: string;
            id: number;
            additional?: {};
            children?: any;
            // value:number;
        }) => HttpClient.put(`/posts/${input.id}`, input),
        updatePage: (input: {
            title: {};
            description?: {};
            attachment: any;
            section_id: string;
            id: number;
            additional?: {};
            children?: any;
            // value:number;
        }) => HttpClient.put(`/pages/${input.id}`, input),
        edit: (input: { section_id: string; page_id: number; active: number; priority: number; title: { en: string; ar: string } }) =>
            HttpClient.put(`/sections/${input.section_id}`, input),

        // allAgin: (param:string) => HttpClient.get(`/brands/index?${param}`),
        // create: (input: BrandFormInput) => HttpClient.post('/brands/store', input),
        // delete: (input: {brand_id: number[]}) => HttpClient.post('/brands/delete', input),
        // findOne: (id: number) => HttpClient.get('/brands/edit', {brand_id: id}),
        // update: (input: {brand_id: string ,name: string,image:any}) => HttpClient.post('/brands/update', input)
    };
    faqs = {
        all: () => HttpClient.get('/faqs'),
        create: (input: any) => HttpClient.post('/faqs', input),
        delete: (input: { brand_id: number[] }) =>
            HttpClient.delete(`/faqs/${input.brand_id}`),
        update: (input: any) => HttpClient.put(`/faqs/${input.id}`, input),
    };

    clientReview = {
        all: () => HttpClient.get('/client-reviews'),
        create: (input: any) => HttpClient.post('/client-reviews', input),
        delete: (input: { brand_id: number[] }) =>
            HttpClient.delete(`/client-reviews/${input.brand_id}`),
        update: (input: any) =>
            HttpClient.put(`/client-reviews/${input.brand_id}`, input),
    };

    reservationReviews = {
        all: (param: string) => HttpClient.get(`/reservations/reviews?${param}`),
        findOne: (id: number) => HttpClient.get(`/reservations/review/${id}`),
        toggle: (id: number) => HttpClient.post(`/reservations/review/toggle/${id}`),
        toggleShowOnPackage: (id: number) =>
            HttpClient.post(`/reservations/review/toggle-show-on-package/${id}`),
    };
    SiteSettings = {
        all: () => HttpClient.get('/settings'),
        update: (input: any) => {
            // Optional `id` (from GET /settings) selects the record; body stays `{ setting }`.
            const { id, ...body } = input ?? {};
            return HttpClient.put(`/settings/${id ?? 1}`, body);
        },
    };
    LandingPages = {
        all: () => HttpClient.get('/landing-pages'),
        findOne: (id: number) => HttpClient.get(`/landing-pages/${id}`),
        create: (input: any) => HttpClient.post('/landing-pages', input),
        update: (input: { id: number; data: any }) => HttpClient.put(`/landing-pages/${input.id}`, input.data),
        delete: (id: number) => HttpClient.delete(`/landing-pages/${id}`),
        updateSection: (input: { pageId: number; sectionId: number; data: any }) =>
            HttpClient.put(`/landing-pages/${input.pageId}/sections/${input.sectionId}`, input.data),
        createSection: (input: { pageId: number; data: any }) =>
            HttpClient.post(`/landing-pages/${input.pageId}/sections`, input.data),
        deleteSection: (input: { pageId: number; sectionId: number }) =>
            HttpClient.delete(`/landing-pages/${input.pageId}/sections/${input.sectionId}`),
    };

    whatsapp = {
        sessionStatus: () =>
            HttpClient.get<WhatsAppSessionStatus>('/whatsapp/session/status'),
        sessionQr: () =>
            HttpClient.get<WhatsAppQrResponse>('/whatsapp/session/qr'),
        sessionReconnect: () =>
            request
                .post<WhatsAppSessionStatus>('/whatsapp/session/reconnect')
                .then((r) => r.data),
        sessionLogout: () =>
            request
                .post<{ success?: boolean; session?: string }>(
                    '/whatsapp/session/logout'
                )
                .then((r) => r.data),
        chats: (params?: {
            search?: string;
            page?: number;
            per_page?: number;
        }) =>
            HttpClient.get<LaravelPaginator<WhatsAppChat>>(
                '/whatsapp/chats',
                params
            ),
        messages: (
            chatId: number,
            params?: {
                per_page?: number;
                before?: string;
                include_system?: boolean | number;
            }
        ) =>
            HttpClient.get<LaravelPaginator<WhatsAppChatMessage>>(
                `/whatsapp/chats/${chatId}/messages`,
                params
            ),
        sendMessage: (chatId: number, message: string) =>
            request
                .post<Omit<SendWhatsAppMessageResult, 'httpStatus'>>(
                    `/whatsapp/chats/${chatId}/messages`,
                    { message }
                )
                .then(
                    (r) =>
                        ({
                            httpStatus: r.status,
                            ...r.data,
                        }) as SendWhatsAppMessageResult
                ),
    };

    appAnalytics = {
        overview: (params?: { from?: string; to?: string }) =>
            HttpClient.get('/analytics/overview', params),
        installations: (params?: { from?: string; to?: string }) =>
            HttpClient.get('/analytics/installations', params),
        devices: (params?: { from?: string; to?: string }) =>
            HttpClient.get('/analytics/devices', params),
        activeUsers: (params?: { date?: string; from?: string; to?: string }) =>
            HttpClient.get('/analytics/active-users', params),
    };

    /** Business insights — Laravel endpoints under /api/admin/insights (permission: insights). */
    insights = {
        funnel: (params?: Record<string, unknown>) =>
            HttpClient.get('/insights/funnel', params),
        channelCohort: (params?: Record<string, unknown>) =>
            HttpClient.get('/insights/channel-cohort', params),
        reconciliation: (params?: Record<string, unknown>) =>
            HttpClient.get('/insights/reconciliation', params),
        coupons: (params?: Record<string, unknown>) =>
            HttpClient.get('/insights/coupons', params),
        cancellationQuality: (params?: Record<string, unknown>) =>
            HttpClient.get('/insights/cancellation-quality', params),
        capacityDemand: (params?: Record<string, unknown>) =>
            HttpClient.get('/insights/capacity-demand', params),
    };

    /**
     * Work Management — Laravel endpoints under /api/admin/work.
     * Enable with NEXT_PUBLIC_WM_BACKEND=laravel (see docs/work-management-api.md).
     */
    workManagement = {
        departments: {
            all: (params?: Record<string, unknown>) =>
                HttpClient.get('/work/departments', params),
            findOne: (id: string | number) =>
                HttpClient.get(`/work/departments/${id}`),
            create: (input: any) => HttpClient.post('/work/departments', input),
            update: (id: string | number, input: any) =>
                HttpClient.patch(`/work/departments/${id}`, input),
            archive: (id: string | number) =>
                HttpClient.post(`/work/departments/${id}/archive`),
        },
        projects: {
            all: (params?: Record<string, unknown>) =>
                HttpClient.get('/work/projects', params),
            findOne: (id: string | number) =>
                HttpClient.get(`/work/projects/${id}`),
            create: (input: any) => HttpClient.post('/work/projects', input),
            update: (id: string | number, input: any) =>
                HttpClient.patch(`/work/projects/${id}`, input),
            workflow: (projectId: string | number) =>
                HttpClient.get(`/work/projects/${projectId}/workflow`),
        },
        workItems: {
            all: (params?: Record<string, unknown>) =>
                HttpClient.get('/work/items', params),
            findOne: (idOrKey: string | number) =>
                HttpClient.get(`/work/items/${idOrKey}`),
            create: (input: any) => HttpClient.post('/work/items', input),
            update: (id: string | number, input: any) =>
                HttpClient.patch(`/work/items/${id}`, input),
            delete: (id: string | number) =>
                HttpClient.delete(`/work/items/${id}`),
            assign: (id: string | number, input: { assignee_id: number | null }) =>
                HttpClient.post(`/work/items/${id}/assign`, input),
            transition: (id: string | number, input: { to_status: string }) =>
                HttpClient.post(`/work/items/${id}/transition`, input),
            children: (id: string | number) =>
                HttpClient.get(`/work/items/${id}/children`),
        },
        comments: {
            all: (workItemId: string | number) =>
                HttpClient.get(`/work/items/${workItemId}/comments`),
            create: (workItemId: string | number, input: { body: string }) =>
                HttpClient.post(`/work/items/${workItemId}/comments`, input),
            update: (commentId: string | number, input: { body: string }) =>
                HttpClient.patch(`/work/comments/${commentId}`, input),
            delete: (commentId: string | number) =>
                HttpClient.delete(`/work/comments/${commentId}`),
        },
        attachments: {
            all: (workItemId: string | number) =>
                HttpClient.get(`/work/items/${workItemId}/attachments`),
            create: (workItemId: string | number, input: any) =>
                HttpClient.post(`/work/items/${workItemId}/attachments`, input),
            delete: (attachmentId: string | number) =>
                HttpClient.delete(`/work/attachments/${attachmentId}`),
        },
        activities: {
            all: (workItemId: string | number) =>
                HttpClient.get(`/work/items/${workItemId}/activities`),
        },
        workLogs: {
            all: (workItemId: string | number) =>
                HttpClient.get(`/work/items/${workItemId}/work-logs`),
            create: (
                workItemId: string | number,
                input: { hours: number; date: string; description?: string }
            ) => HttpClient.post(`/work/items/${workItemId}/work-logs`, input),
        },
        links: {
            all: (workItemId: string | number) =>
                HttpClient.get(`/work/items/${workItemId}/links`),
            create: (
                workItemId: string | number,
                input: { target_id: number; type: string }
            ) => HttpClient.post(`/work/items/${workItemId}/links`, input),
            delete: (linkId: string | number) =>
                HttpClient.delete(`/work/links/${linkId}`),
        },
        savedViews: {
            all: () => HttpClient.get('/work/saved-views'),
            create: (input: { name: string; filters: Record<string, unknown> }) =>
                HttpClient.post('/work/saved-views', input),
            delete: (id: string | number) =>
                HttpClient.delete(`/work/saved-views/${id}`),
        },
        notifications: {
            all: () => HttpClient.get('/work/notifications'),
            markRead: (id: string | number) =>
                HttpClient.post(`/work/notifications/${id}/read`),
            markAllRead: () => HttpClient.post('/work/notifications/read-all'),
        },
        workflows: {
            all: () => HttpClient.get('/work/workflows'),
            findOne: (id: string) => HttpClient.get(`/work/workflows/${id}`),
            upsert: (id: string, input: any) =>
                HttpClient.put(`/work/workflows/${id}`, input),
        },
        dashboard: {
            kpis: () => HttpClient.get('/work/dashboard/kpis'),
        },
    };

    highlights = {
        all: (param = '') => HttpClient.get(`/highlights${param ? `?${param}` : ''}`),
        findOne: (id: string | number) => HttpClient.get(`/highlights/${id}`),
        create: (input: any) => HttpClient.post('/highlights', input, {
            headers: { 'Content-Type': 'multipart/form-data' },
        }),
        update: (input: { id: string | number; data: any }) => {
            if (input.data instanceof FormData) {
                return HttpClient.post(`/highlights/${input.id}`, input.data, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                });
            }
            return HttpClient.put(`/highlights/${input.id}`, input.data);
        },
        delete: (id: string | number) => HttpClient.delete(`/highlights/${id}`),
        toggleActive: (id: string | number) => HttpClient.post(`/highlights/${id}/toggle-active`, {}),
        elements: {
            create: (input: { highlightId: string | number; data: any }) =>
                HttpClient.post(`/highlights/${input.highlightId}/elements`, input.data, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                }),
            update: (input: { highlightId: string | number; elementId: string | number; data: any }) =>
                HttpClient.post(`/highlights/${input.highlightId}/elements/${input.elementId}`, input.data, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                }),
            delete: (input: { highlightId: string | number; elementId: string | number }) =>
                HttpClient.delete(`/highlights/${input.highlightId}/elements/${input.elementId}`),
            toggleActive: (input: { highlightId: string | number; elementId: string | number }) =>
                HttpClient.post(`/highlights/${input.highlightId}/elements/${input.elementId}/toggle-active`, {}),
        },
        settings: {
            get: () => HttpClient.get('/highlights/settings'),
            update: (data: { highlight_image_duration_seconds: number }) =>
                HttpClient.put('/highlights/settings', data),
        },
    };

    onboardingScreens = {
        all: (param = '') => HttpClient.get(`/onboarding-screens${param ? `?${param}` : ''}`),
        findOne: (id: string | number) => HttpClient.get(`/onboarding-screens/${id}`),
        // Create and update are multipart and always POST (PHP can't read multipart on PUT).
        create: (input: FormData) => HttpClient.post('/onboarding-screens', input, {
            headers: { 'Content-Type': 'multipart/form-data' },
        }),
        update: (input: { id: string | number; data: FormData }) =>
            HttpClient.post(`/onboarding-screens/${input.id}`, input.data, {
                headers: { 'Content-Type': 'multipart/form-data' },
            }),
        delete: (id: string | number) => HttpClient.delete(`/onboarding-screens/${id}`),
        reorder: (ids: number[]) => HttpClient.post('/onboarding-screens/reorder', { ids }),
        toggleActive: (id: string | number) =>
            HttpClient.post(`/onboarding-screens/${id}/toggle-active`, {}),
    };

    supportTickets = {
        config: () => HttpClient.get<any>('/support-tickets/config'),
        stats: () => HttpClient.get<any>('/support-tickets/stats'),
        unreadCount: () => HttpClient.get<any>('/support-tickets/unread-count'),
        agents: () => HttpClient.get<any>('/support-tickets/agents'),
        all: (param = '') => HttpClient.get<any>(`/support-tickets${param ? `?${param}` : ''}`),
        findOne: (id: string | number) => HttpClient.get<any>(`/support-tickets/${id}`),
        messages: (id: string | number, params: { cursor?: string | null; limit?: number } = {}) =>
            HttpClient.get<any>(`/support-tickets/${id}/messages`, {
                limit: params.limit ?? 30,
                ...(params.cursor ? { cursor: params.cursor } : {}),
            }),
        markRead: (id: string | number, lastReadMessageId?: number) =>
            HttpClient.post<any>(
                `/support-tickets/${id}/read`,
                lastReadMessageId ? { last_read_message_id: lastReadMessageId } : {}
            ),
        sendMessage: (id: string | number, input: SendSupportTextInput) =>
            HttpClient.post<any>(`/support-tickets/${id}/messages`, input),
        sendMedia: (id: string | number, input: SendSupportMediaInput) => {
            const form = new FormData();
            form.append('type', input.type);
            if (input.fileName) form.append('file', input.file, input.fileName);
            else form.append('file', input.file);
            if (input.client_message_id) form.append('client_message_id', input.client_message_id);
            Object.entries(input.metadata ?? {}).forEach(([key, value]) => {
                if (value !== undefined && value !== null) form.append(`metadata[${key}]`, String(value));
            });
            return HttpClient.post<any>(`/support-tickets/${id}/messages/media`, form, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });
        },
        deleteMessage: (id: string | number, messageId: string | number) =>
            HttpClient.delete<any>(`/support-tickets/${id}/messages/${messageId}`),
        changeStage: (id: string | number, stage: 'in_progress' | 'resolved') =>
            HttpClient.patch<any>(`/support-tickets/${id}/stage`, { stage }),
        claim: (id: string | number) => HttpClient.post<any>(`/support-tickets/${id}/claim`, {}),
        assign: (id: string | number, userId: number | null, note?: string) =>
            HttpClient.post<any>(`/support-tickets/${id}/assign`, { user_id: userId, ...(note ? { note } : {}) }),
        activities: (id: string | number, cursor?: string | null) =>
            HttpClient.get<any>(`/support-tickets/${id}/activities`, cursor ? { cursor } : {}),
        close: (id: string | number, note?: string) =>
            HttpClient.post<any>(`/support-tickets/${id}/close`, note ? { note } : {}),
        dismissCloseRequest: (id: string | number) =>
            HttpClient.post<any>(`/support-tickets/${id}/close-request/dismiss`, {}),
        settings: {
            get: () => HttpClient.get<any>('/support-tickets/settings'),
            update: (data: SupportTicketsSettings) => HttpClient.put<any>('/support-tickets/settings', data),
        },
    };

    geoRegions = {
        all: (param = '') => HttpClient.get(`/geo-regions${param ? `?${param}` : ''}`),
        findOne: (id: string | number) => HttpClient.get(`/geo-regions/${id}`),
        create: (input: any) => HttpClient.post('/geo-regions', input),
        update: (input: { id: string | number; data: any }) =>
            HttpClient.put(`/geo-regions/${input.id}`, input.data),
        delete: (id: string | number) => HttpClient.delete(`/geo-regions/${id}`),
        toggleActive: (id: string | number) =>
            HttpClient.post(`/geo-regions/${id}/toggle-active`, {}),
        bulkUpdate: (input: any) => HttpClient.patch<any>('/geo-regions/bulk', input),
        visits: (id: string | number, param = '') =>
            HttpClient.get(`/geo-regions/${id}/visits${param ? `?${param}` : ''}`),
    };

    campaigns = {
        all: (param = '') => HttpClient.get(`/campaigns${param ? `?${param}` : ''}`),
        findOne: (id: string | number) => HttpClient.get(`/campaigns/${id}`),
        create: (input: any) => HttpClient.post('/campaigns', input),
        update: (input: { id: string | number; data: any }) =>
            HttpClient.patch(`/campaigns/${input.id}`, input.data),
        delete: (id: string | number) => HttpClient.delete(`/campaigns/${id}`),
    };

    referrals = {
        settings: () => HttpClient.get<any>('/referrals/settings'),
        updateSettings: (data: Record<string, unknown>) => HttpClient.put<any>('/referrals/settings', data),
        updateProgram: (key: string, data: Record<string, unknown>) =>
            HttpClient.put<any>(`/referrals/programs/${key}`, data),
        auditLogs: (param = '') => HttpClient.get<any>(`/referrals/audit-logs${param ? `?${param}` : ''}`),
        influencers: (param = '') => HttpClient.get<any>(`/referrals/influencers${param ? `?${param}` : ''}`),
        influencer: (id: string | number) => HttpClient.get<any>(`/referrals/influencers/${id}`),
        createInfluencer: (data: Record<string, unknown>) => HttpClient.post<any>('/referrals/influencers', data),
        updateInfluencer: (id: string | number, data: Record<string, unknown>) =>
            HttpClient.put<any>(`/referrals/influencers/${id}`, data),
        createDeal: (influencerId: string | number, data: Record<string, unknown>) =>
            HttpClient.post<any>(`/referrals/influencers/${influencerId}/deals`, data),
        updateDeal: (influencerId: string | number, dealId: string | number, data: Record<string, unknown>) =>
            HttpClient.put<any>(`/referrals/influencers/${influencerId}/deals/${dealId}`, data),
        list: (param = '') => HttpClient.get<any>(`/referrals${param ? `?${param}` : ''}`),
        show: (id: string | number) => HttpClient.get<any>(`/referrals/${id}`),
        overview: (param = '') => HttpClient.get<any>(`/referrals/overview${param ? `?${param}` : ''}`),
        flags: (param = '') => HttpClient.get<any>(`/referrals/flags${param ? `?${param}` : ''}`),
        approveFlag: (id: string | number, note?: string) =>
            HttpClient.post<any>(`/referrals/flags/${id}/approve`, { note: note || null }),
        rejectFlag: (id: string | number, reason: string) =>
            HttpClient.post<any>(`/referrals/flags/${id}/reject`, { reason }),
        payouts: (param = '') => HttpClient.get<any>(`/referrals/payouts${param ? `?${param}` : ''}`),
        payout: (id: string | number) => HttpClient.get<any>(`/referrals/payouts/${id}`),
        generatePayouts: (period: string) => HttpClient.post<any>('/referrals/payouts/generate', { period }),
        approvePayout: (id: string | number) => HttpClient.post<any>(`/referrals/payouts/${id}/approve`, {}),
        markPayoutPaid: (id: string | number, transfer_reference: string) =>
            HttpClient.post<any>(`/referrals/payouts/${id}/mark-paid`, { transfer_reference }),
        exportPayout: (id: string | number) =>
            request.get<Blob>(`/referrals/payouts/${id}/export`, { responseType: 'blob' }),
    };
}


export default new Client();