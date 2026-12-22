'use client';

import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import cn from '@/utils/class-names';
import {
  PiPhone,
  PiMapPin,
  PiUser,
  PiCalendar,
  PiPencilSimpleBold,
  PiEye,
  PiClock,
  PiListChecks,
} from 'react-icons/pi';
import { useModal } from '@/app/shared/modal-views/use-modal';
import KanbanCardModal from './kanban-card-modal';
import KanbanCardViewModal from './kanban-card-view-modal';
import ActivityLogsModal from './activity-logs-modal';
import LeadsQualificationModal from './leads-qualification-modal';
import KanbanAssignFlag from './kanban-assign-flag';
import {
  formatCommunicationChannelLabel,
  isMarketingSystemCommunicationChannel,
} from './kanban-column-select-options';
import { useState, useRef } from 'react';
import { useUiString } from '@/hooks/use-ui-string';

interface KanbanItem {
  id: number;
  name: string;
  status: string | null;
  mobile_phone?: string;
  reason?: string;
  age?: number;
  gender?: string;
  lead_source?: string;
  address_1?: string;
  city?: string;
  state?: string;
  offer?: string;
  agent_name?: string;
  notes?: string;
  created_at?: string;
  updated_at?: string;
  activity_logs?: Array<{
    id: number;
    description: string;
    causer_name: string | null;
    causer_id: number | null;
    changes?: {
      attributes?: Record<string, any>;
      old?: Record<string, any>;
    };
    created_at: string;
  }>;
  [key: string]: any;
}

interface KanbanCardProps {
  item: KanbanItem;
  isDragging?: boolean;
  canEdit?: boolean;
  canViewDetails?: boolean;
  canViewActivityLogs?: boolean;
  canViewQualifications?: boolean;
  canAssign?: boolean;
  canSelfAssign?: boolean;
  isAdmin?: boolean;
  currentUserId?: string | number | null;
  supportType?: string;
}

export default function KanbanCard({
  item,
  isDragging = false,
  canEdit = true,
  canViewDetails = true,
  canViewActivityLogs = true,
  canViewQualifications = true,
  canAssign = false,
  canSelfAssign = false,
  isAdmin = false,
  currentUserId = null,
  supportType,
}: KanbanCardProps) {
  const { openModal } = useModal();
  const ui = useUiString();
  const [hasMoved, setHasMoved] = useState(false);
  const justDragged = useRef(false);
  const clickStartPos = useRef<{ x: number; y: number; time: number } | null>(
    null
  );
  const dragTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging: isSortableDragging,
  } = useSortable({
    id: item.id,
    disabled: isDragging,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isSortableDragging ? 0.5 : 1,
  };

  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    openModal({
      view: (
        <KanbanCardModal
          item={item}
          canEdit={canEdit}
          supportType={supportType}
        />
      ),
      customSize: '90vw',
    });
  };

  const handleViewClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    openModal({
      view: <KanbanCardViewModal item={item} canEdit={canEdit} />,
      customSize: '1000px',
    });
  };

  const handleActivityLogsClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    openModal({
      view: (
        <ActivityLogsModal
          activityLogs={item.activity_logs || []}
          itemName={item.name}
        />
      ),
      customSize: '900px',
    });
  };

  const handleQualificationClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    openModal({
      view: (
        <LeadsQualificationModal
          customerSupportId={item.id}
          itemName={item.name}
        />
      ),
      customSize: '760px',
    });
  };

  // Handle click on card (only if not dragging)
  const handleClick = (e: React.MouseEvent) => {
    // Don't open modal if we just finished dragging or are currently dragging
    if (isSortableDragging || hasMoved || justDragged.current) {
      justDragged.current = false;
      return;
    }

    // Check if it was a real click (not a drag end)
    if (clickStartPos.current) {
      const deltaX = Math.abs(e.clientX - clickStartPos.current.x);
      const deltaY = Math.abs(e.clientY - clickStartPos.current.y);
      const timeDelta = Date.now() - clickStartPos.current.time;

      // Only open modal if it was a quick click with minimal movement
      if (deltaX < 5 && deltaY < 5 && timeDelta < 300) {
        e.stopPropagation();
        if (canEdit) {
          openModal({
            view: (
              <KanbanCardModal
                item={item}
                canEdit={canEdit}
                supportType={supportType}
              />
            ),
            customSize: '90vw',
          });
        } else if (canViewDetails) {
          openModal({
            view: <KanbanCardViewModal item={item} canEdit={canEdit} />,
            customSize: '1000px',
          });
        }
      }
    }
  };

  // Handle double-click to open modal (doesn't interfere with drag)
  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isSortableDragging) {
      if (!canEdit && !canViewDetails) return;
      openModal({
        view: canEdit ? (
          <KanbanCardModal
            item={item}
            canEdit={canEdit}
            supportType={supportType}
          />
        ) : (
          <KanbanCardViewModal item={item} canEdit={canEdit} />
        ),
        customSize: canEdit ? '90vw' : '1000px',
      });
    }
  };

  // Track mouse down for click detection
  const handleMouseDown = (e: React.MouseEvent) => {
    // Only track if it's a left click
    if (e.button === 0) {
      clickStartPos.current = {
        x: e.clientX,
        y: e.clientY,
        time: Date.now(),
      };
      setHasMoved(false);

      // Set a timeout to detect if user is dragging
      dragTimeoutRef.current = setTimeout(() => {
        setHasMoved(true);
      }, 100);
    }
  };

  // Track mouse move to detect dragging
  const handleMouseMove = (e: React.MouseEvent) => {
    if (clickStartPos.current) {
      const deltaX = Math.abs(e.clientX - clickStartPos.current.x);
      const deltaY = Math.abs(e.clientY - clickStartPos.current.y);

      // If moved more than 5px, consider it a drag
      if (deltaX > 5 || deltaY > 5) {
        setHasMoved(true);
        justDragged.current = true;
        if (dragTimeoutRef.current) {
          clearTimeout(dragTimeoutRef.current);
          dragTimeoutRef.current = null;
        }
      }
    }
  };

  // Clean up on mouse up
  const handleMouseUp = () => {
    if (dragTimeoutRef.current) {
      clearTimeout(dragTimeoutRef.current);
      dragTimeoutRef.current = null;
    }

    // If we moved significantly, mark as dragged
    if (hasMoved) {
      justDragged.current = true;
    }

    // Reset after a short delay to allow click handler to check
    setTimeout(() => {
      clickStartPos.current = null;
      setHasMoved(false);
      // Reset justDragged after a longer delay to prevent click after drag
      setTimeout(() => {
        justDragged.current = false;
      }, 200);
    }, 50);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      className={cn(
        'group relative cursor-grab rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition-all hover:border-[#143087]/40 hover:shadow-md dark:border-gray-700 dark:bg-gray-800',
        isSortableDragging && 'cursor-grabbing opacity-50',
        isDragging && 'rotate-3 shadow-xl'
      )}
    >
      {/* Edit, View, and Activity Logs Buttons - positioned absolutely to not interfere with drag */}
      {(canEdit || canViewDetails || canViewActivityLogs || canViewQualifications) && (
        <div className="absolute end-2 top-2 z-10 flex flex-col gap-1.5 opacity-0 transition-opacity group-hover:opacity-100">
          {canEdit && (
            <button
              onClick={handleEditClick}
              onPointerDown={(e) => e.stopPropagation()}
              className="rounded-full bg-blue-50 p-1.5 text-[#143087] hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-900/50"
              title={ui('Edit')}
            >
              <PiPencilSimpleBold className="h-4 w-4" />
            </button>
          )}
          {canViewDetails && (
            <button
              onClick={handleViewClick}
              onPointerDown={(e) => e.stopPropagation()}
              className="rounded-full bg-blue-50 p-1.5 text-[#143087] hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-900/50"
              title={ui('View')}
            >
              <PiEye className="h-4 w-4" />
            </button>
          )}
          {canViewActivityLogs && (
            <button
              onClick={handleActivityLogsClick}
              onPointerDown={(e) => e.stopPropagation()}
              className="rounded-full bg-blue-50 p-1.5 text-[#143087] hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-900/50"
              title={ui('Activity Logs')}
            >
              <PiClock className="h-4 w-4" />
            </button>
          )}
          {canViewQualifications && (
            <button
              onClick={handleQualificationClick}
              onPointerDown={(e) => e.stopPropagation()}
              className="rounded-full bg-blue-50 p-1.5 text-[#143087] hover:bg-blue-100 dark:bg-blue-900/30 dark:hover:bg-blue-900/50"
              title={ui('Lead Qualification')}
            >
              <PiListChecks className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* Card Header */}
      <div className="mb-3 pr-12">
        <h3 className="font-semibold text-gray-900 dark:text-gray-100">
          {item.name || ui('Unnamed Customer')}
        </h3>
        {item.agent_name && (
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {ui('Agent')}: {item.agent_name}
          </p>
        )}
        <KanbanAssignFlag
          leadId={item.id}
          assignedToId={item.assigned_to_id ?? null}
          assignment={item.assignment ?? null}
          canAssign={canAssign}
          canSelfAssign={canSelfAssign}
          isAdmin={isAdmin}
          currentUserId={currentUserId}
        />
      </div>

      {/* Card Content */}
      <div className="space-y-2 text-sm">
        {item.mobile_phone && (
          <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300">
            <PiPhone className="h-4 w-4 text-gray-400" />
            <span>{item.mobile_phone}</span>
          </div>
        )}

        {item.reason && (
          <div className="flex items-start gap-2">
            <PiUser className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" />
            <span className="text-gray-600 dark:text-gray-300">
              {item.reason}
            </span>
          </div>
        )}

        {item.status_reason && (
          <div className="rounded-md bg-red-50 px-2 py-1 text-xs font-medium text-red-700 dark:bg-red-900/30 dark:text-red-300">
            Reason: {String(item.status_reason).replace(/_/g, ' ')}
          </div>
        )}

        {item.last_follow_up_at && (
          <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
            <PiClock className="h-3.5 w-3.5" />
            <span>Last follow-up: {item.last_follow_up_at}</span>
          </div>
        )}

        {(item.address_1 || item.city || item.state) && (
          <div className="flex items-start gap-2">
            <PiMapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-gray-400" />
            <span className="text-gray-600 dark:text-gray-300">
              {[item.address_1, item.city, item.state].filter(Boolean).join(', ')}
            </span>
          </div>
        )}

        {item.offer && (
          <div className="rounded-lg bg-blue-50 px-2 py-1 text-xs font-medium text-[#143087] dark:bg-blue-900/30 dark:text-blue-300">
            {ui('Offer')}: {item.offer}
          </div>
        )}

        {item.lead_source && (
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {ui('Source')}: {item.lead_source}
          </div>
        )}

        {supportType === 'marketing' &&
          isMarketingSystemCommunicationChannel(item.communication_channel) && (
            <div className="text-xs text-gray-500 dark:text-gray-400">
              {ui('Channel')}: {formatCommunicationChannelLabel(item.communication_channel)}
            </div>
          )}

        {(Number(item.communication_times) > 0 || Number(item.rework) > 0) && (
          <div className="flex flex-wrap gap-1.5">
            {Number(item.communication_times) > 0 && (
              <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-[#143087] dark:bg-blue-900/30 dark:text-blue-300">
                {ui('Contacts')}: {item.communication_times}
              </span>
            )}
            {Number(item.rework) > 0 && (
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                {ui('Rework')}: {item.rework}
              </span>
            )}
          </div>
        )}

        {item.age && (
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {ui('Age')}: {item.age} {item.gender && `• ${ui(String(item.gender))}`}
          </div>
        )}

        {(item.created_at || item.updated_at) && (
          <div className="space-y-1 text-xs text-gray-400">
            {item.created_at && (
              <div className="flex items-center gap-2">
                <PiCalendar className="h-3 w-3" />
                <span>{ui('Created')}: {item.created_at}</span>
              </div>
            )}
            {item.updated_at && (
              <div className="flex items-center gap-2">
                <PiCalendar className="h-3 w-3" />
                <span>{ui('Modified On')}: {item.updated_at}</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Notes Preview */}
      {item.notes && (
        <div className="mt-3 border-t border-gray-200 pt-2 dark:border-gray-700">
          <p className="line-clamp-2 text-xs text-gray-500 dark:text-gray-400">
            {item.notes}
          </p>
        </div>
      )}
    </div>
  );
}
