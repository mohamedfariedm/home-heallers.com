'use client';

import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Text } from '@/components/ui/text';
import Spinner from '@/components/ui/spinner';
import {
  useBulkVerifyB2bSessions,
  useUnverifyB2bSession,
  useVerifyB2bSession,
} from '@/framework/b2b';
import { resolveLocalizedName } from '@/utils/resolve-localized-name';
import type { B2bSessionRow } from '@/types/b2b';
import B2bSessionsFilterElement from './filter-element';
import { UiString } from '@/components/ui/ui-string';
import { useUiString } from '@/hooks/use-ui-string';

const SKIP_REASONS: Record<string, string> = {
  session_not_completed: 'Not completed',
  session_not_b2b: 'Not B2B',
  session_already_billed: 'Already billed',
};

export default function B2bSessionsTable({
  data = [],
  isLoading,
}: {
  data: B2bSessionRow[];
  isLoading?: boolean;
}) {
  const ui = useUiString();
  const [selected, setSelected] = useState<number[]>([]);
  const [bulkSkipped, setBulkSkipped] = useState<
    { id: number; code: string }[] | null
  >(null);

  const { mutate: verify, isPending: verifying } = useVerifyB2bSession();
  const { mutate: unverify, isPending: unverifying } = useUnverifyB2bSession();
  const { mutate: bulkVerify, isPending: bulkPending } =
    useBulkVerifyB2bSessions();

  const rows = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  const toggle = (id: number) => {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    if (selected.length === rows.length) setSelected([]);
    else setSelected(rows.map((r) => r.id));
  };

  const onBulkVerify = () => {
    if (!selected.length) return;
    setBulkSkipped(null);
    bulkVerify(selected, {
      onSuccess: (result: any) => {
        setBulkSkipped(result?.skipped ?? []);
        setSelected([]);
      },
    });
  };

  return (
    <div className="space-y-4">
      <B2bSessionsFilterElement />

      <div className="flex items-center justify-between gap-3">
        <Text className="text-sm text-gray-600">
          {selected.length} {ui('selected')}
        </Text>
        <Button
          size="sm"
          disabled={!selected.length || bulkPending}
          onClick={onBulkVerify}
        >
          {bulkPending ? <Spinner size="sm" className="me-2" /> : null}
          {ui('Bulk verify')}
        </Button>
      </div>

      {bulkSkipped && bulkSkipped.length > 0 ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <p className="font-medium">{ui('Skipped sessions:')}</p>
          <ul className="mt-1 list-inside list-disc">
            {bulkSkipped.map((s) => (
              <li key={s.id}>
                #{s.id}: {ui(SKIP_REASONS[s.code] || s.code)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white">
        {isLoading ? (
          <div className="flex justify-center py-16">
            <Spinner size="lg" />
          </div>
        ) : (
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 text-start">
              <tr>
                <th className="px-3 py-2">
                  <Checkbox
                    checked={
                      rows.length > 0 && selected.length === rows.length
                    }
                    onChange={toggleAll}
                  />
                </th>
                <th className="px-3 py-2"><UiString value="Date" /></th>
                <th className="px-3 py-2"><UiString value="Referral" /></th>
                <th className="px-3 py-2"><UiString value="Center" /></th>
                <th className="px-3 py-2"><UiString value="Patient" /></th>
                <th className="px-3 py-2"><UiString value="Service" /></th>
                <th className="px-3 py-2"><UiString value="Status" /></th>
                <th className="px-3 py-2"><UiString value="Verified" /></th>
                <th className="px-3 py-2"><UiString value="Billing" /></th>
                <th className="px-3 py-2"><UiString value="Price" /></th>
                <th className="px-3 py-2"><UiString value="Actions" /></th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={11}
                    className="px-3 py-10 text-center text-gray-500"
                  >
                    <UiString value="No sessions found" />
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="border-t border-gray-100">
                    <td className="px-3 py-2">
                      <Checkbox
                        checked={selected.includes(row.id)}
                        onChange={() => toggle(row.id)}
                      />
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">{row.date}</td>
                    <td className="px-3 py-2 font-mono text-xs">
                      {row.referral_id || '—'}
                    </td>
                    <td className="px-3 py-2">
                      {row.center?.code ? `${row.center.code} · ` : ''}
                      {resolveLocalizedName(row.center?.name)}
                    </td>
                    <td className="px-3 py-2">
                      <div>{row.client?.name}</div>
                      {row.client?.national_id ? (
                        <div className="text-xs text-gray-500">
                          {row.client.national_id}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-3 py-2">
                      {resolveLocalizedName(row.service?.name)}
                    </td>
                    <td className="px-3 py-2 capitalize"><UiString value={row.status} /></td>
                    <td className="px-3 py-2">
                      {row.verified_at ? (
                        <Badge color="success">Verified</Badge>
                      ) : (
                        <Badge color="warning">Unverified</Badge>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      {row.billing_status ? <UiString value={row.billing_status} /> : '—'}
                    </td>
                    <td className="px-3 py-2">
                      {row.contract_unit_price ?? '—'}
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex gap-2">
                        {!row.verified_at ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={verifying}
                            onClick={() => verify(row.id)}
                          >
                            Verify
                          </Button>
                        ) : row.billing_status === 'unbilled' ||
                          !row.billing_status ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={unverifying}
                            onClick={() => unverify(row.id)}
                          >
                            Unverify
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
