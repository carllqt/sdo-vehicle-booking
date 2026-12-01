import Icon from '@/Components/Icon';
import Modal from '@/Components/Modal';
import StatusBadge, { formatDateTime, formatTime } from '@/Components/StatusBadge';
import { Button } from '@/Components/UI';
import axios from 'axios';
import { useEffect, useMemo, useState } from 'react';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const chip = {
    pending: 'bg-amber-50 text-amber-800 ring-amber-200 hover:bg-amber-100',
    approved: 'bg-emerald-50 text-emerald-800 ring-emerald-200 hover:bg-emerald-100',
    completed: 'bg-slate-100 text-slate-600 ring-slate-200 hover:bg-slate-200',
};
const dot = { pending: 'bg-amber-500', approved: 'bg-emerald-500', completed: 'bg-slate-400' };

const pad = (n) => String(n).padStart(2, '0');
const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (s) => new Date(String(s).replace(' ', 'T'));
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

/** 6-week grid (Sunday start) covering the given month. */
function buildGrid(month) {
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const start = addDays(first, -first.getDay());
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
}

function EventDetail({ event, onClose }) {
    return (
        <div>
            <div className="flex items-start gap-4 px-6 pt-6">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                    <Icon name="pin" className="h-6 w-6" />
                </span>
                <div className="min-w-0 flex-1">
                    <h2 className="text-lg font-semibold text-gray-900">{event.title}</h2>
                    <p className="text-sm text-gray-500">{event.purpose}</p>
                </div>
                <button onClick={onClose} className="rounded-lg p-1 text-gray-400 hover:bg-gray-100" aria-label="Close">
                    <Icon name="x" className="h-5 w-5" />
                </button>
            </div>
            <dl className="space-y-3 px-6 py-5 text-sm">
                {[
                    ['info', 'Status', <StatusBadge key="s" status={event.status} />],
                    ['calendar', 'Departure', formatDateTime(event.start)],
                    ['clock', 'Return', formatDateTime(event.end)],
                    ['truck', 'Vehicle', event.vehicle ?? <span className="italic text-gray-400">Not yet assigned</span>],
                    ['building', 'Office', event.office],
                    ['user', 'Requested by', event.requester],
                    ['users', 'Passengers', event.passengers],
                ]
                    .filter(([, , v]) => v !== undefined && v !== null && v !== '')
                    .map(([icon, label, value]) => (
                        <div key={label} className="flex items-center justify-between gap-4">
                            <dt className="flex items-center gap-2 text-gray-500">
                                <Icon name={icon} className="h-4 w-4" />
                                {label}
                            </dt>
                            <dd className="text-right font-medium text-gray-900">{value}</dd>
                        </div>
                    ))}
            </dl>
            {event.url && (
                <div className="flex justify-end border-t border-gray-100 bg-gray-50 px-6 py-4">
                    <Button href={event.url} icon="eye">
                        Open request
                    </Button>
                </div>
            )}
        </div>
    );
}

function DayDetail({ date, events, onPick, onClose, onSelectDate }) {
    const past = date < new Date(new Date().toDateString());
    return (
        <div>
            <div className="flex items-start justify-between gap-4 px-6 pt-6">
                <div>
                    <h2 className="text-lg font-semibold text-gray-900">
                        {date.toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric' })}
                    </h2>
                    <p className="text-sm text-gray-500">
                        {events.length ? `${events.length} trip${events.length > 1 ? 's' : ''} scheduled` : 'No trips scheduled'}
                    </p>
                </div>
                <button onClick={onClose} className="rounded-lg p-1 text-gray-400 hover:bg-gray-100" aria-label="Close">
                    <Icon name="x" className="h-5 w-5" />
                </button>
            </div>
            <ul className="max-h-80 space-y-2 overflow-y-auto px-6 py-5">
                {events.length === 0 && (
                    <li className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500">
                        All vehicles are free as far as the schedule shows.
                    </li>
                )}
                {events.map((e) => (
                    <li key={e.id}>
                        <button
                            onClick={() => onPick(e)}
                            className="flex w-full items-center gap-3 rounded-xl border border-gray-200 p-3 text-left transition hover:border-blue-200 hover:bg-blue-50/40"
                        >
                            <span className={'h-10 w-1 shrink-0 rounded-full ' + dot[e.status]} />
                            <span className="min-w-0 flex-1">
                                <span className="block truncate text-sm font-semibold text-gray-900">{e.title}</span>
                                <span className="block truncate text-xs text-gray-500">
                                    {formatTime(e.start)} – {formatTime(e.end)}
                                    {e.vehicle && ` · ${e.vehicle}`}
                                </span>
                            </span>
                            <StatusBadge status={e.status} />
                        </button>
                    </li>
                ))}
            </ul>
            {onSelectDate && !past && (
                <div className="flex justify-end border-t border-gray-100 bg-gray-50 px-6 py-4">
                    <Button
                        icon="plus"
                        onClick={() => {
                            onSelectDate(keyOf(date));
                            onClose();
                        }}
                    >
                        Request a trip on this day
                    </Button>
                </div>
            )}
        </div>
    );
}

/**
 * Month calendar of trips (pending, approved, completed) from /calendar/events.
 * onSelectDate(yyyy-mm-dd) is optional; when given, a day can be used to start a request.
 */
export default function TripCalendar({ onSelectDate, refreshKey = 0 }) {
    const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
    const [events, setEvents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [openEvent, setOpenEvent] = useState(null);
    const [openDay, setOpenDay] = useState(null);

    const grid = useMemo(() => buildGrid(month), [month]);
    const todayKey = keyOf(new Date());

    useEffect(() => {
        let alive = true;
        setLoading(true);
        setFailed(false);
        axios
            .get(route('calendar.events'), { params: { start: keyOf(grid[0]), end: keyOf(grid[41]) } })
            .then((r) => alive && setEvents(r.data))
            .catch(() => alive && setFailed(true))
            .finally(() => alive && setLoading(false));
        return () => {
            alive = false;
        };
    }, [grid, refreshKey]);

    // day key -> events touching that day
    const byDay = useMemo(() => {
        const map = {};
        for (const e of events) {
            const s = parse(e.start);
            const end = parse(e.end);
            for (let d = new Date(s.getFullYear(), s.getMonth(), s.getDate()); d <= end; d = addDays(d, 1)) {
                (map[keyOf(d)] ??= []).push(e);
            }
        }
        return map;
    }, [events]);

    const shift = (n) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + n, 1));
    const monthTotal = new Set(
        grid.filter((d) => d.getMonth() === month.getMonth()).flatMap((d) => (byDay[keyOf(d)] ?? []).map((e) => e.id)),
    ).size;

    return (
        <div>
            {/* Toolbar */}
            <div className="flex flex-col gap-3 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3">
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                        <Icon name="calendar" className="h-5 w-5" />
                    </span>
                    <div>
                        <h3 className="font-semibold text-gray-900">
                            {month.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' })}
                        </h3>
                        <p className="text-xs text-gray-500">
                            {loading ? 'Loading schedule…' : `${monthTotal} trip${monthTotal === 1 ? '' : 's'} this month`}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}>
                        Today
                    </Button>
                    <div className="inline-flex rounded-lg ring-1 ring-inset ring-gray-300">
                        <button
                            onClick={() => shift(-1)}
                            className="rounded-l-lg px-2.5 py-1.5 text-gray-600 hover:bg-gray-50"
                            aria-label="Previous month"
                        >
                            <Icon name="arrowLeft" className="h-4 w-4" />
                        </button>
                        <button
                            onClick={() => shift(1)}
                            className="rounded-r-lg border-l border-gray-300 px-2.5 py-1.5 text-gray-600 hover:bg-gray-50"
                            aria-label="Next month"
                        >
                            <Icon name="arrowRight" className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </div>

            {failed && (
                <div className="mx-5 mt-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    <Icon name="warning" className="h-4 w-4" />
                    Couldn't load the schedule. Check your connection and try again.
                </div>
            )}

            {/* Grid */}
            <div className={'p-2 sm:p-4 transition-opacity ' + (loading ? 'opacity-50' : '')}>
                <div className="grid grid-cols-7 pb-2 text-center text-[11px] font-semibold uppercase tracking-wide text-gray-500">
                    {WEEKDAYS.map((d) => (
                        <div key={d}>{d}</div>
                    ))}
                </div>
                <div className="grid grid-cols-7 overflow-hidden rounded-xl border border-gray-200 bg-gray-200 [gap:1px]">
                    {grid.map((d) => {
                        const k = keyOf(d);
                        const list = byDay[k] ?? [];
                        const inMonth = d.getMonth() === month.getMonth();
                        const isToday = k === todayKey;
                        return (
                            <div
                                key={k}
                                role="button"
                                tabIndex={0}
                                onClick={() => setOpenDay(d)}
                                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setOpenDay(d)}
                                className={
                                    'group min-h-[3.5rem] cursor-pointer p-1 text-left outline-none transition focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 sm:min-h-[6.5rem] sm:p-1.5 ' +
                                    (inMonth ? 'bg-white hover:bg-blue-50/40' : 'bg-slate-50 text-gray-400 hover:bg-slate-100')
                                }
                            >
                                <div className="flex items-center justify-between">
                                    <span
                                        className={
                                            'inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ' +
                                            (isToday ? 'bg-blue-600 text-white' : inMonth ? 'text-gray-700' : 'text-gray-400')
                                        }
                                    >
                                        {d.getDate()}
                                    </span>
                                    {list.length > 0 && (
                                        <span className="hidden text-[10px] font-medium text-gray-400 sm:inline">{list.length}</span>
                                    )}
                                </div>

                                {/* Phones: dots */}
                                <div className="mt-1 flex flex-wrap gap-0.5 sm:hidden">
                                    {list.slice(0, 4).map((e) => (
                                        <span key={e.id} className={'h-1.5 w-1.5 rounded-full ' + dot[e.status]} />
                                    ))}
                                </div>

                                {/* Larger screens: chips */}
                                <div className="mt-1 hidden space-y-0.5 sm:block">
                                    {list.slice(0, 3).map((e) => (
                                        <button
                                            key={e.id}
                                            onClick={(ev) => {
                                                ev.stopPropagation();
                                                setOpenEvent(e);
                                            }}
                                            title={`${e.title} · ${formatTime(e.start)}`}
                                            className={
                                                'block w-full truncate rounded px-1.5 py-0.5 text-left text-[11px] font-medium ring-1 ring-inset transition ' +
                                                chip[e.status]
                                            }
                                        >
                                            {keyOf(parse(e.start)) === k && (
                                                <span className="font-semibold">{formatTime(e.start).replace(':00', '')} </span>
                                            )}
                                            {e.title}
                                        </button>
                                    ))}
                                    {list.length > 3 && (
                                        <span className="block px-1.5 text-[11px] font-medium text-blue-600 group-hover:underline">
                                            +{list.length - 3} more
                                        </span>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Legend */}
                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-xs text-gray-500">
                    {[
                        ['approved', 'Approved'],
                        ['pending', 'Pending approval'],
                        ['completed', 'Completed'],
                    ].map(([s, label]) => (
                        <span key={s} className="inline-flex items-center gap-1.5">
                            <span className={'h-2.5 w-2.5 rounded-full ' + dot[s]} />
                            {label}
                        </span>
                    ))}
                    <span className="ms-auto hidden sm:inline">Click a day or a trip for details</span>
                </div>
            </div>

            <Modal show={!!openDay && !openEvent} onClose={() => setOpenDay(null)} maxWidth="lg">
                {openDay && (
                    <DayDetail
                        date={openDay}
                        events={byDay[keyOf(openDay)] ?? []}
                        onPick={setOpenEvent}
                        onClose={() => setOpenDay(null)}
                        onSelectDate={onSelectDate}
                    />
                )}
            </Modal>
            <Modal show={!!openEvent} onClose={() => setOpenEvent(null)} maxWidth="md">
                {openEvent && <EventDetail event={openEvent} onClose={() => setOpenEvent(null)} />}
            </Modal>
        </div>
    );
}
