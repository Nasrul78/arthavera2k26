"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { photoboothConfig, formatIDR } from "@/config/photobooth";
import {
  parseStoredOrder,
  validateOrder,
  type Order,
  type OrderErrors,
  type OrderInput,
} from "@/lib/photobooth/order";
import { Button, Checkbox, Field, Icon, NumberStepper, SectionCard, TextInput, describedBy } from "@/components/ui";

const initial: OrderInput = {
  name: "",
  whatsapp: "",
  email: "",
  groupSize: 1,
  socialConsent: false,
  agreeTerms: false,
};

export function OrderForm() {
  const [values, setValues] = useState<OrderInput>(initial);
  const [touched, setTouched] = useState<Partial<Record<keyof OrderInput, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [serverErrors, setServerErrors] = useState<OrderErrors>({});
  const [draftOrderId, setDraftOrderId] = useState<string | undefined>(undefined);
  const [order, setOrder] = useState<Order | null>(null);
  const { group, package: pkg, storageKey, ticketStorageKey } = photoboothConfig;

  const clientErrors = validateOrder(values);
  const isValid = Object.keys(clientErrors).length === 0;
  const fieldError = (key: keyof OrderInput) =>
    serverErrors[key] ?? (submitted || touched[key] ? clientErrors[key] : undefined);

  const update = <K extends keyof OrderInput>(key: K, value: OrderInput[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (serverErrors[key]) {
      setServerErrors((prev) => ({ ...prev, [key]: undefined }));
    }
    if (submitError) setSubmitError(null);
  };

  const markTouched = (key: keyof OrderInput) => {
    setTouched((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
    setSubmitError(null);
    setServerErrors({});

    if (!isValid) {
      document.getElementById(Object.keys(clientErrors)[0])?.focus();
      return;
    }

    let existingId = draftOrderId;
    if (!existingId) {
      try {
        const prev = parseStoredOrder(sessionStorage.getItem(storageKey));
        if (prev?.status !== "paid" && prev?.id) {
          existingId = prev.id;
        }
      } catch {
        // Ignore storage errors
      }
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/photobooth/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, orderId: existingId }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        order?: Order;
        error?: string;
        errors?: OrderErrors;
      };

      if (!res.ok || !data.order) {
        if (data.errors) setServerErrors(data.errors);
        setSubmitError(data.error ?? "Gagal menyimpan pesanan. Silakan coba lagi.");
        return;
      }

      try {
        sessionStorage.setItem(storageKey, JSON.stringify(data.order));
        sessionStorage.removeItem(ticketStorageKey);
      } catch {
        // Ignore storage errors
      }

      setDraftOrderId(data.order.id);
      setOrder(data.order);
    } catch {
      setSubmitError("Koneksi terputus saat menyimpan pesanan. Periksa jaringan lalu coba lagi.");
    } finally {
      setSubmitting(false);
    }
  };

  if (order) {
    const paymentHref = order.id
      ? `/photobooth/payment?id=${encodeURIComponent(order.id)}`
      : "/photobooth/payment";

    return (
      <SectionCard eyebrow="Langkah 1 dari 3" title="Periksa data pesanan">
        <dl className="grid gap-4 sm:grid-cols-2">
          {[
            ["Nama", order.name],
            ["WhatsApp", `+${order.whatsapp}`],
            ["Email", order.email],
            ["Jumlah Orang", `${order.groupSize} orang`],
            ["Paket", pkg.name],
            ["Izin publikasi medsos", order.socialConsent ? "Bersedia" : "Tidak"],
          ].map(([label, value]) => (
            <div key={label} className="rounded-sm bg-crimson-950/60 p-4">
              <dt className="text-sm text-parchment-400">{label}</dt>
              <dd className="break-words font-label text-lg text-parchment-50">{value}</dd>
            </div>
          ))}
        </dl>
        <hr className="my-6 border-crimson-800" />
        <div className="space-y-2 text-sm text-parchment-200">
          <div className="flex items-center justify-between">
            <span>Harga Paket</span>
            <span>{formatIDR(order.basePrice)}</span>
          </div>
          <div className="flex items-center justify-between">
            <span>Kode Unik (ID Pembayaran)</span>
            <span className="text-gold-300">+{formatIDR(order.uniqueCode)}</span>
          </div>
        </div>
        <div className="mt-3 flex items-baseline justify-between border-t border-crimson-800/70 pt-3">
          <span className="font-label text-lg">Total Bayar</span>
          <span className="font-label text-3xl font-bold text-parchment-50">{formatIDR(order.total)}</span>
        </div>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="ghost" onClick={() => setOrder(null)}>
            <Icon name="chevronLeft" size={18} /> Ubah Data
          </Button>
          <Link href={paymentHref} className="btn-gold">
            Lanjut ke Pembayaran <Icon name="arrowRight" size={18} />
          </Link>
        </div>
      </SectionCard>
    );
  }

  const nameError = fieldError("name");
  const whatsappError = fieldError("whatsapp");
  const emailError = fieldError("email");
  const groupSizeError = fieldError("groupSize");
  const agreeTermsError = fieldError("agreeTerms");

  return (
    <SectionCard eyebrow="Langkah 1 dari 3" title="Data pemesan">
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field id="name" label="Nama Lengkap" required error={nameError}>
          <TextInput
            id="name"
            name="name"
            autoComplete="name"
            placeholder="Nama lengkapmu"
            value={values.name}
            invalid={!!nameError}
            onChange={(e) => update("name", e.target.value)}
            onBlur={() => markTouched("name")}
            {...describedBy("name", nameError)}
          />
        </Field>

        <Field id="whatsapp" label="Nomor WhatsApp" required error={whatsappError} hint="Kami mengirim nomor antrean dan soft copy foto ke nomor ini.">
          <TextInput
            id="whatsapp"
            name="whatsapp"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0812 3456 7890"
            value={values.whatsapp}
            invalid={!!whatsappError}
            onChange={(e) => update("whatsapp", e.target.value)}
            onBlur={() => markTouched("whatsapp")}
            {...describedBy("whatsapp", whatsappError, true)}
          />
        </Field>

        <Field id="email" label="Email" required error={emailError}>
          <TextInput
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="nama@email.com"
            value={values.email}
            invalid={!!emailError}
            onChange={(e) => update("email", e.target.value)}
            onBlur={() => markTouched("email")}
            {...describedBy("email", emailError)}
          />
        </Field>

        <Field id="groupSize" label="Jumlah Orang" required error={groupSizeError} hint={`Satu sesi muat hingga ${group.max} orang.`}>
          <NumberStepper
            id="groupSize"
            value={values.groupSize}
            min={group.min}
            max={group.max}
            unit="orang"
            invalid={!!groupSizeError}
            onChange={(v) => {
              markTouched("groupSize");
              update("groupSize", v);
            }}
            aria-describedby={groupSizeError ? "groupSize-error" : "groupSize-hint"}
          />
        </Field>

        <hr className="border-crimson-800" />

        <Checkbox
          id="socialConsent"
          name="socialConsent"
          checked={values.socialConsent}
          onChange={(e) => update("socialConsent", e.target.checked)}
          label="Izinkan panitia mengunggah hasil foto kami ke media sosial Arthavera."
          description="Opsional. Lewati kotak ini jika ingin fotomu tetap pribadi."
        />
        <Checkbox
          id="agreeTerms"
          name="agreeTerms"
          checked={values.agreeTerms}
          onChange={(e) => {
            markTouched("agreeTerms");
            update("agreeTerms", e.target.checked);
          }}
          error={agreeTermsError}
          label={`Saya setuju sesi foto hanya berlaku pada ${photoboothConfig.event.dateLabel} dengan sistem antrean di tempat dan pembayaran QRIS.`}
        />

        {submitError && (
          <p role="alert" className="flex items-center gap-2 rounded-sm border border-crimson-500/60 bg-crimson-950/80 px-3.5 py-2.5 text-sm text-crimson-200">
            <Icon name="warning" size={16} className="shrink-0 text-gold-300" />
            <span>{submitError}</span>
          </p>
        )}

        <Button
          type="submit"
          variant="royal"
          fullWidth
          loading={submitting}
          disabled={!isValid || submitting}
          className="mt-2 h-13 text-lg"
        >
          Lanjutkan
        </Button>
      </form>
    </SectionCard>
  );
}
