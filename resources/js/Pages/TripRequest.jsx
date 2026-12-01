import ApplicationLogo from '@/Components/ApplicationLogo';
import FlashMessage from '@/Components/FlashMessage';
import Icon from '@/Components/Icon';
import Modal from '@/Components/Modal';
import StatusBadge, { formatDateTime, formatDuration } from '@/Components/StatusBadge';
import TripCalendar from '@/Components/TripCalendar';
import { Alert, Button, Card, CardHeader, Field, Input, Textarea } from '@/Components/UI';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';

const OFFICES = [
    'Office of the Schools Division Superintendent',
    'Curriculum Implementation Division',
    'School Governance and Operations Division',
    'Administrative Services',
    'Finance Section',
    'Records Section',
    'ICT Unit',
    'Legal Unit',
    'Supply Section',
];

const REMEMBER_KEY = 'sdo-trip-requester';

const localNow = () => {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
};

function readRemembered() {
    try {
        return JSON.parse(localStorage.getItem(REMEMBER_KEY)) ?? {};
    } catch {
        return {};
    }
}

function PublicHeader() {
    const { auth } = usePage().props;
    return (
        <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/90 backdrop-blur">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                <Link href={route('request.create')}>
                    <ApplicationLogo showText />
                </Link>
                <nav className="flex items-center gap-1 sm:gap-2">
                    <a
                        href="#track"
                        className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100 hover:text-gray-900 sm:inline-flex"
                    >
                        <Icon name="search" className="h-4 w-4" />
                        Track a request
                    </a>
                    {auth.user ? (
                        <Button href={route('dashboard')} variant="secondary" size="sm" icon="home">
                            Dashboard
                        </Button>
                    ) : (
                        <Button href={route('login')} variant="ghost" size="sm" icon="user">
                            Motorpool login
                        </Button>
                    )}
                </nav>
            </div>
        </header>
    );
}

function ReferenceResult({ lookup, submitted }) {
    const [copied, setCopied] = useState(false);
    const [confirmCancel, setConfirmCancel] = useState(false);
    const [cancelling, setCancelling] = useState(false);

    if (lookup.not_found) {
        return (
            <Alert tone="danger">
                No trip request found for <span className="font-mono font-semibold">{lookup.not_found}</span>. Check the code and try again.
            </Alert>
        );
    }

    const copy = () => {
        navigator.clipboard?.writeText(lookup.reference).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    const cancel = () =>
        router.patch(route('request.cancel', lookup.reference), {}, {
            preserveScroll: true,
            onStart: () => setCancelling(true),
            onFinish: () => {
                setCancelling(false);
                setConfirmCancel(false);
            },
        });

    const statusText = {
        pending: 'Waiting for the Motorpool to review and assign a vehicle.',
        approved: 'Approved. Your vehicle is assigned.',
        rejected: 'Not approved. See the Motorpool remarks below.',
        cancelled: 'This request was cancelled.',
        completed: 'This trip is completed.',
    }[lookup.status];

    return (
        <Card className="overflow-hidden">
            {submitted && (
                <div className="flex items-start gap-3 bg-gradient-to-r from-emerald-600 to-emerald-500 p-5 text-white">
                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/20">
                        <Icon name="check" className="h-6 w-6" />
                    </span>
                    <div>
                        <div className="text-lg font-semibold">Request submitted!</div>
                        <div className="text-sm text-emerald-50">
                            Save your reference code. You'll need it to check the status or cancel.
                        </div>
                    </div>
                </div>
            )}
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <div className="text-xs font-medium uppercase tracking-wide text-gray-500">Reference code</div>
                    <div className="mt-1 flex items-center gap-2">
                        <span className="rounded-lg border-2 border-dashed border-blue-200 bg-blue-50 px-3 py-1 font-mono text-xl font-bold tracking-widest text-blue-700">
                            {lookup.reference}
                        </span>
                        <Button variant="ghost" size="sm" onClick={copy} icon={copied ? 'check' : 'clipboard'}>
                            {copied ? 'Copied' : 'Copy'}
                        </Button>
                    </div>
                </div>
                <div className="sm:text-right">
                    <StatusBadge status={lookup.status} size="lg" />
                    <p className="mt-1 text-sm text-gray-500">{statusText}</p>
                </div>
            </div>
            <dl className="grid gap-4 border-t border-gray-100 p-5 text-sm sm:grid-cols-2">
                {[
                    ['pin', 'Destination', lookup.destination],
                    ['document', 'Purpose', lookup.purpose],
                    ['calendar', 'Departure', formatDateTime(lookup.departure_at)],
                    ['clock', 'Return', formatDateTime(lookup.return_at)],
                    ['user', 'Requested by', `${lookup.requester_name}${lookup.requester_office ? ` · ${lookup.requester_office}` : ''}`],
                    ['truck', 'Vehicle', lookup.vehicle ?? 'Not yet assigned'],
                ].map(([icon, label, value]) => (
                    <div key={label} className="flex gap-3">
                        <Icon name={icon} className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                        <div>
                            <dt className="text-xs text-gray-500">{label}</dt>
                            <dd className="font-medium text-gray-900">{value}</dd>
                        </div>
                    </div>
                ))}
            </dl>
            {lookup.admin_remarks && (
                <div className="mx-5 mb-5">
                    <Alert tone={lookup.status === 'rejected' ? 'danger' : 'success'}>
                        <span className="font-semibold">Motorpool remarks:</span> {lookup.admin_remarks}
                    </Alert>
                </div>
            )}
            {lookup.status === 'pending' && (
                <div className="flex justify-end border-t border-gray-100 bg-gray-50 px-5 py-3">
                    <Button variant="dangerSoft" size="sm" icon="ban" onClick={() => setConfirmCancel(true)}>
                        Cancel this request
                    </Button>
                </div>
            )}

            <Modal show={confirmCancel} onClose={() => setConfirmCancel(false)} maxWidth="md">
                <div className="flex gap-4 px-6 pt-6">
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600">
                        <Icon name="ban" className="h-6 w-6" />
                    </span>
                    <div>
                        <h2 className="text-lg font-semibold text-gray-900">Cancel trip request {lookup.reference}?</h2>
                        <p className="mt-1 text-sm text-gray-500">This can't be undone. You can file a new request anytime.</p>
                    </div>
                </div>
                <div className="mt-6 flex flex-col-reverse gap-2 border-t border-gray-100 bg-gray-50 px-6 py-4 sm:flex-row sm:justify-end">
                    <Button variant="secondary" onClick={() => setConfirmCancel(false)}>
                        Go back
                    </Button>
                    <Button variant="danger" icon="ban" loading={cancelling} onClick={cancel}>
                        Yes, cancel it
                    </Button>
                </div>
            </Modal>
        </Card>
    );
}

function TrackForm({ initial }) {
    const [ref, setRef] = useState(initial ?? '');
    const submit = (e) => {
        e.preventDefault();
        if (!ref.trim()) return;
        router.get(route('request.create'), { ref: ref.trim().toUpperCase() }, { preserveScroll: true });
    };
    return (
        <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
            <Input
                icon="search"
                value={ref}
                onChange={(e) => setRef(e.target.value.toUpperCase())}
                placeholder="e.g. TR-7K2QXM"
                className="font-mono uppercase tracking-wider"
                aria-label="Reference code"
            />
            <Button type="submit" variant="secondary" disabled={!ref.trim()}>
                Check status
            </Button>
        </form>
    );
}

export default function TripRequest({ lookup, submitted }) {
    const remembered = useRef(readRemembered()).current;
    const formRef = useRef(null);
    const [remember, setRemember] = useState(Boolean(remembered.requester_name));

    const { data, setData, post, processing, errors } = useForm({
        requester_name: remembered.requester_name ?? '',
        requester_office: remembered.requester_office ?? '',
        requester_position: remembered.requester_position ?? '',
        requester_contact: remembered.requester_contact ?? '',
        purpose: '',
        destination: '',
        passenger_count: 1,
        passengers: '',
        departure_at: '',
        return_at: '',
        website: '', // honeypot
    });

    // Bring the result card into view after submitting or looking up a code.
    useEffect(() => {
        if (lookup) document.getElementById('track')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, [lookup]);

    const pickDate = (day) => {
        setData((d) => ({
            ...d,
            departure_at: `${day}T08:00`,
            return_at: d.return_at && d.return_at.slice(0, 10) >= day ? d.return_at : `${day}T17:00`,
        }));
        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const submit = (e) => {
        e.preventDefault();
        try {
            if (remember) {
                const { requester_name, requester_office, requester_position, requester_contact } = data;
                localStorage.setItem(
                    REMEMBER_KEY,
                    JSON.stringify({ requester_name, requester_office, requester_position, requester_contact }),
                );
            } else {
                localStorage.removeItem(REMEMBER_KEY);
            }
        } catch {
            // Storage blocked: nothing to remember.
        }
        post(route('request.store'), { preserveScroll: true });
    };

    const badRange = data.departure_at && data.return_at && data.return_at <= data.departure_at;
    const duration = data.departure_at && data.return_at && !badRange ? formatDuration(data.departure_at, data.return_at) : '';
    const ready =
        data.requester_name && data.requester_office && data.purpose && data.destination && data.departure_at && data.return_at && !badRange;

    return (
        <>
            <Head title="Request a Trip" />
            <div className="min-h-screen bg-slate-50">
                <PublicHeader />
                <FlashMessage />

                <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
                    {/* Intro */}
                    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-700 via-blue-600 to-sky-500 p-6 text-white shadow-sm sm:p-8">
                        <div className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10" />
                        <Icon name="truck" className="absolute -bottom-6 right-6 hidden h-36 w-36 text-white/15 md:block" strokeWidth={1} />
                        <div className="relative max-w-2xl">
                            <h1 className="text-2xl font-bold sm:text-3xl">Request a service vehicle</h1>
                            <p className="mt-2 text-blue-100">
                                Check the schedule below, then fill in the form. No login needed. You'll get a reference code to track
                                your request.
                            </p>
                            <div className="mt-5 flex flex-wrap gap-2">
                                <Button
                                    variant="secondary"
                                    className="!text-blue-700"
                                    icon="plus"
                                    onClick={() => formRef.current?.scrollIntoView({ behavior: 'smooth' })}
                                >
                                    Go to the form
                                </Button>
                                <a
                                    href="#track"
                                    className="inline-flex items-center gap-2 rounded-lg bg-white/15 px-4 py-2 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/25"
                                >
                                    <Icon name="search" className="h-4 w-4" />
                                    Track a request
                                </a>
                            </div>
                        </div>
                    </div>

                    {/* Calendar */}
                    <Card className="overflow-hidden">
                        <TripCalendar onSelectDate={pickDate} />
                    </Card>

                    {/* Track / result */}
                    <section id="track" className="scroll-mt-24 space-y-4">
                        {lookup && <ReferenceResult lookup={lookup} submitted={submitted} />}
                        <Card>
                            <div className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
                                <div className="flex items-center gap-3">
                                    <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                                        <Icon name="search" className="h-5 w-5" />
                                    </span>
                                    <div>
                                        <h3 className="font-semibold text-gray-900">Already filed a request?</h3>
                                        <p className="text-sm text-gray-500">Enter your reference code to see its status.</p>
                                    </div>
                                </div>
                                <div className="md:w-96">
                                    <TrackForm initial={lookup?.reference ?? lookup?.not_found} />
                                </div>
                            </div>
                        </Card>
                    </section>

                    {/* Form */}
                    <form ref={formRef} onSubmit={submit} className="grid scroll-mt-24 gap-6 lg:grid-cols-3" noValidate>
                        <div className="space-y-6 lg:col-span-2">
                            <Card>
                                <CardHeader icon="user" title="Your details" subtitle="Who is requesting the trip" />
                                <div className="grid gap-5 p-5 sm:grid-cols-2">
                                    <Field label="Full name" htmlFor="requester_name" required error={errors.requester_name}>
                                        <Input
                                            id="requester_name"
                                            autoComplete="name"
                                            value={data.requester_name}
                                            error={errors.requester_name}
                                            onChange={(e) => setData('requester_name', e.target.value)}
                                            placeholder="Juan Dela Cruz"
                                        />
                                    </Field>
                                    <Field label="Office / division" htmlFor="requester_office" required error={errors.requester_office}>
                                        <Input
                                            id="requester_office"
                                            list="offices"
                                            icon="building"
                                            value={data.requester_office}
                                            error={errors.requester_office}
                                            onChange={(e) => setData('requester_office', e.target.value)}
                                            placeholder="Start typing or pick one"
                                        />
                                        <datalist id="offices">
                                            {OFFICES.map((o) => (
                                                <option key={o} value={o} />
                                            ))}
                                        </datalist>
                                    </Field>
                                    <Field label="Position" htmlFor="requester_position" error={errors.requester_position}>
                                        <Input
                                            id="requester_position"
                                            value={data.requester_position}
                                            onChange={(e) => setData('requester_position', e.target.value)}
                                            placeholder="e.g. Education Program Supervisor"
                                        />
                                    </Field>
                                    <Field
                                        label="Contact number"
                                        htmlFor="requester_contact"
                                        hint="So the Motorpool can reach you about this trip."
                                        error={errors.requester_contact}
                                    >
                                        <Input
                                            id="requester_contact"
                                            type="tel"
                                            inputMode="tel"
                                            value={data.requester_contact}
                                            onChange={(e) => setData('requester_contact', e.target.value)}
                                            placeholder="09XX XXX XXXX"
                                        />
                                    </Field>
                                    <label className="flex items-center gap-2 text-sm text-gray-600 sm:col-span-2">
                                        <input
                                            type="checkbox"
                                            checked={remember}
                                            onChange={(e) => setRemember(e.target.checked)}
                                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                        />
                                        Remember my details on this computer
                                    </label>
                                </div>
                            </Card>

                            <Card>
                                <CardHeader icon="pin" title="Where and why" subtitle="Official business details" />
                                <div className="space-y-5 p-5">
                                    <Field label="Purpose of travel" htmlFor="purpose" required error={errors.purpose}>
                                        <Input
                                            id="purpose"
                                            value={data.purpose}
                                            error={errors.purpose}
                                            onChange={(e) => setData('purpose', e.target.value)}
                                            placeholder="e.g. School monitoring visit"
                                        />
                                    </Field>
                                    <Field label="Destination" htmlFor="destination" required error={errors.destination}>
                                        <Input
                                            id="destination"
                                            icon="pin"
                                            value={data.destination}
                                            error={errors.destination}
                                            onChange={(e) => setData('destination', e.target.value)}
                                            placeholder="e.g. Tumauini National High School"
                                        />
                                    </Field>
                                </div>
                            </Card>

                            <Card>
                                <CardHeader
                                    icon="calendar"
                                    title="When"
                                    subtitle="Tip: click a day on the calendar above to fill this in"
                                />
                                <div className="grid gap-5 p-5 sm:grid-cols-2">
                                    <Field label="Departure" htmlFor="departure_at" required error={errors.departure_at}>
                                        <Input
                                            id="departure_at"
                                            type="datetime-local"
                                            min={localNow()}
                                            value={data.departure_at}
                                            error={errors.departure_at}
                                            onChange={(e) => setData('departure_at', e.target.value)}
                                        />
                                    </Field>
                                    <Field
                                        label="Expected return"
                                        htmlFor="return_at"
                                        required
                                        error={errors.return_at || (badRange && 'Return must be after departure.')}
                                    >
                                        <Input
                                            id="return_at"
                                            type="datetime-local"
                                            min={data.departure_at || localNow()}
                                            value={data.return_at}
                                            error={errors.return_at || badRange}
                                            onChange={(e) => setData('return_at', e.target.value)}
                                        />
                                    </Field>
                                    {duration && (
                                        <div className="sm:col-span-2">
                                            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                                                <Icon name="clock" className="h-3.5 w-3.5" />
                                                Trip length: {duration}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </Card>

                            <Card>
                                <CardHeader icon="users" title="Who's going" />
                                <div className="space-y-5 p-5">
                                    <Field label="Number of passengers" htmlFor="passenger_count" required error={errors.passenger_count}>
                                        <div className="inline-flex items-center rounded-lg border border-gray-300 bg-white shadow-sm">
                                            <button
                                                type="button"
                                                onClick={() => setData('passenger_count', Math.max(1, Number(data.passenger_count) - 1))}
                                                className="px-3 py-2 text-lg leading-none text-gray-500 hover:text-gray-900"
                                                aria-label="Fewer passengers"
                                            >
                                                −
                                            </button>
                                            <input
                                                id="passenger_count"
                                                type="number"
                                                min="1"
                                                max="50"
                                                value={data.passenger_count}
                                                onChange={(e) => setData('passenger_count', e.target.value)}
                                                className="w-14 border-0 border-x border-gray-200 p-2 text-center text-sm focus:ring-0"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setData('passenger_count', Math.min(50, Number(data.passenger_count) + 1))}
                                                className="px-3 py-2 text-lg leading-none text-gray-500 hover:text-gray-900"
                                                aria-label="More passengers"
                                            >
                                                +
                                            </button>
                                        </div>
                                    </Field>
                                    <Field label="Names of passengers" htmlFor="passengers" hint="Optional. One name per line." error={errors.passengers}>
                                        <Textarea
                                            id="passengers"
                                            rows={4}
                                            value={data.passengers}
                                            onChange={(e) => setData('passengers', e.target.value)}
                                            placeholder={'Juan Dela Cruz\nMaria Santos'}
                                        />
                                    </Field>
                                </div>
                            </Card>

                            {/* Honeypot: hidden from people, bots fill it. */}
                            <input
                                type="text"
                                name="website"
                                tabIndex={-1}
                                autoComplete="off"
                                value={data.website}
                                onChange={(e) => setData('website', e.target.value)}
                                className="hidden"
                                aria-hidden="true"
                            />
                        </div>

                        {/* Live summary */}
                        <div className="lg:sticky lg:top-24 lg:self-start">
                            <Card className="overflow-hidden">
                                <div className="bg-gradient-to-br from-blue-600 to-blue-700 p-5 text-white">
                                    <div className="text-xs font-medium uppercase tracking-wide text-blue-100">Summary</div>
                                    <div className="mt-1 text-lg font-semibold">{data.destination || 'Destination'}</div>
                                    <div className="text-sm text-blue-100">{data.purpose || 'Purpose of travel'}</div>
                                </div>
                                <dl className="space-y-3 p-5 text-sm">
                                    {[
                                        ['user', 'Requester', data.requester_name],
                                        ['calendar', 'Departure', data.departure_at && formatDateTime(data.departure_at)],
                                        ['clock', 'Return', data.return_at && formatDateTime(data.return_at)],
                                        ['users', 'Passengers', data.passenger_count],
                                    ].map(([icon, label, value]) => (
                                        <div key={label} className="flex items-center justify-between gap-3">
                                            <dt className="flex items-center gap-2 text-gray-500">
                                                <Icon name={icon} className="h-4 w-4" />
                                                {label}
                                            </dt>
                                            <dd className="truncate text-right font-medium text-gray-900">{value || '—'}</dd>
                                        </div>
                                    ))}
                                </dl>
                                <div className="space-y-3 border-t border-gray-100 p-5">
                                    {Object.keys(errors).length > 0 && (
                                        <Alert tone="danger">Please fix the highlighted fields.</Alert>
                                    )}
                                    <Button type="submit" size="lg" icon="check" className="w-full" loading={processing} disabled={!ready}>
                                        Submit Request
                                    </Button>
                                    <p className="flex gap-2 text-xs text-gray-500">
                                        <Icon name="info" className="h-4 w-4 shrink-0" />
                                        The Motorpool reviews requests and assigns a vehicle. Keep your reference code to check the
                                        status.
                                    </p>
                                </div>
                            </Card>
                        </div>
                    </form>
                </main>

                <footer className="border-t border-gray-200 py-6 text-center text-sm text-gray-500">
                    SDO Ilagan Vehicle Booking · For official use only
                </footer>
            </div>
        </>
    );
}
