'use client';

import { Button } from '@/components/ui/button';
import { Popover } from '@/components/ui/popover';
import { Title, Text } from '@/components/ui/text';
import DeletePopover from '@/app/shared/delete-popover';
import { PiTrashFill } from 'react-icons/pi';
import { useTranslation } from 'react-i18next';

interface TableFooterProps {
  checkedItems: string[];
  handleDelete: (ids: string[]) => void;
}

export default function TableFooter({
  checkedItems,
  handleDelete,
  children,
}: React.PropsWithChildren<TableFooterProps>) {
  const { t } = useTranslation();
  if (checkedItems.length === 0) {
    return null;
  }

  return (
    <div className="sticky bottom-0 left-0 z-10 mt-2.5 flex w-full items-center justify-between rounded-md border border-gray-300 bg-gray-0 px-5 py-3.5 text-gray-900 shadow-sm dark:border-gray-300 dark:bg-gray-100 dark:text-white dark:active:bg-gray-100">
      <div>
        <DeletePopover
        title={t('shared_delete_selected_title', 'Delete selected items')}
        description={t(
          'shared_delete_selected_confirm',
          'Are you sure you want to delete the selected items?'
        )}
        onDelete={() => handleDelete(checkedItems)}
        >
        <span>
          <Text as="strong">{checkedItems.length}</Text>{' '}
          {t('shared_selected', 'selected')}{' '}
          <Button
            size="sm"
            variant="text"
            className="underline"
            color="danger"
            // onClick={() => {
            //   handleDelete(checkedItems);
            // }}
          >
            {t('shared_delete_them', 'Delete Them')}
          </Button>
        </span>
        </DeletePopover>
      </div>
      {children}
    </div>
  );
}
