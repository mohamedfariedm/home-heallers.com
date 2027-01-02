'use client';

import { useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import Spinner from '@/components/ui/spinner';
import { useCategories } from '@/framework/categories';
import {
  useCenterServicePrices,
  useDeleteCenterServicePrice,
  useUpsertCenterServicePrice,
} from '@/framework/centers';
import { resolveLocalizedName } from '@/utils/resolve-localized-name';
import type { CenterServicePrice } from '@/types/b2b';
import toast from 'react-hot-toast';

type Props = {
  centerId: number;
};

const emptyForm = {
  category_id: '',
  unit_price: '',
  price_includes_vat: false,
  discount_pct: '0',
  is_active: true,
};

export default function CenterPriceList({ centerId }: Props) {
  const { data, isLoading, isError, error, refetch, isFetching } =
    useCenterServicePrices(centerId);
  const { data: categoriesData, isLoading: categoriesLoading } = useCategories(
    'limit=1000'
  );
  const { mutate: upsert, isPending: saving } =
    useUpsertCenterServicePrice(centerId);
  const { mutate: remove, isPending: deleting } =
    useDeleteCenterServicePrice(centerId);

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);

  const prices: CenterServicePrice[] = useMemo(() => {
    const raw = (data as any)?.data ?? data ?? [];
    return (Array.isArray(raw) ? raw : []) as CenterServicePrice[];
  }, [data]);

  const categories = useMemo(() => {
    const list = categoriesData?.data ?? [];
    return Array.isArray(list) ? list : [];
  }, [categoriesData]);

  const startEdit = (row: CenterServicePrice) => {
    setEditingId(row.id);
    setForm({
      category_id: String(row.category_id),
      unit_price: String(row.unit_price ?? ''),
      price_includes_vat: !!row.price_includes_vat,
      discount_pct: String(row.discount_pct ?? '0'),
      is_active: row.is_active !== false,
    });
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const onSave = () => {
    if (!form.category_id) {
      toast.error('Select a category');
      return;
    }
    if (!form.unit_price || Number(form.unit_price) < 0) {
      toast.error('Enter a valid unit price');
      return;
    }
    upsert(
      {
        category_id: Number(form.category_id),
        unit_price: form.unit_price,
        price_includes_vat: form.price_includes_vat,
        discount_pct: form.discount_pct || 0,
        is_active: form.is_active,
      },
      { onSuccess: () => resetForm() }
    );
  };

  return (
    <div className="space-y-4 px-6 pb-4">
      <div className="rounded-lg border border-gray-200 p-4 space-y-3">
        <p className="text-sm font-medium text-gray-800">
          {editingId ? 'Edit category price' : 'Add / upsert category price'}
        </p>
        <p className="text-xs text-gray-500">
          One price per category. Every service in that category uses it.
        </p>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Category *
            </label>
            <select
              value={form.category_id}
              disabled={!!editingId || categoriesLoading}
              onChange={(e) =>
                setForm((f) => ({ ...f, category_id: e.target.value }))
              }
              className="w-full rounded-lg border border-gray-300 px-3 py-2"
            >
              <option value="">Select category</option>
              {categories.map((category: any) => (
                <option key={category.id} value={category.id}>
                  {resolveLocalizedName(category.name)}
                </option>
              ))}
            </select>
          </div>
          <Input
            label="Unit price *"
            type="number"
            step="0.01"
            min="0"
            value={form.unit_price}
            onChange={(e) =>
              setForm((f) => ({ ...f, unit_price: e.target.value }))
            }
          />
          <Input
            label="Discount %"
            type="number"
            step="0.01"
            min="0"
            max="100"
            value={form.discount_pct}
            onChange={(e) =>
              setForm((f) => ({ ...f, discount_pct: e.target.value }))
            }
          />
          <div className="flex flex-col justify-end gap-2 pb-1">
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={form.price_includes_vat}
                onChange={() =>
                  setForm((f) => ({
                    ...f,
                    price_includes_vat: !f.price_includes_vat,
                  }))
                }
              />
              Price includes VAT
            </label>
            <label className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={form.is_active}
                onChange={() =>
                  setForm((f) => ({ ...f, is_active: !f.is_active }))
                }
              />
              Active
            </label>
          </div>
        </div>
        <div className="flex gap-2">
          <Button type="button" onClick={onSave} disabled={saving}>
            {saving ? <Spinner size="sm" className="me-2" /> : null}
            {editingId ? 'Update' : 'Save'}
          </Button>
          {editingId ? (
            <Button type="button" variant="outline" onClick={resetForm}>
              Cancel
            </Button>
          ) : null}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-200">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left">
            <tr>
              <th className="px-3 py-2">Category</th>
              <th className="px-3 py-2">Unit price</th>
              <th className="px-3 py-2">VAT incl.</th>
              <th className="px-3 py-2">Discount %</th>
              <th className="px-3 py-2">Active</th>
              <th className="px-3 py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={6} className="px-3 py-6">
                  <div className="flex justify-center">
                    <Spinner size="lg" />
                  </div>
                </td>
              </tr>
            ) : isError ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-red-600">
                  <p className="mb-2">
                    Could not load prices
                    {error?.message ? `: ${error.message}` : ''}
                  </p>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isFetching}
                    onClick={() => refetch()}
                  >
                    Try again
                  </Button>
                </td>
              </tr>
            ) : prices.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-gray-500">
                  No prices yet
                </td>
              </tr>
            ) : (
              prices.map((row) => (
                <tr key={row.id} className="border-t border-gray-100">
                  <td className="px-3 py-2">
                    {resolveLocalizedName(row.category?.name) ||
                      `#${row.category_id}`}
                  </td>
                  <td className="px-3 py-2">{row.unit_price}</td>
                  <td className="px-3 py-2">
                    {row.price_includes_vat ? 'Yes' : 'No'}
                  </td>
                  <td className="px-3 py-2">{row.discount_pct}</td>
                  <td className="px-3 py-2">
                    {row.is_active ? 'Yes' : 'No'}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => startEdit(row)}
                      >
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={deleting}
                        onClick={() => remove(row.id)}
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
