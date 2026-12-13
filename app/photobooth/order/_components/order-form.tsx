"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { photoboothConfig, formatIDR } from "@/config/photobooth";
import { toOrder, validateOrder, type Order, type OrderInput } from "@/lib/photobooth/order";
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
  const [order, setOrder] = useState<Order | null>(null);
  const { group, package: pkg, storageKey, ticketStorageKey } = photoboothConfig;

  const allErrors = validateOrder(values);
  const isValid = Object.keys(allErrors).length === 0;
  const fieldError = (key: keyof OrderInput) => (submitted || touched[key] ? allErrors[key] : undefined);

  const update = <K extends keyof OrderInput>(key: K, value: OrderInput[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const markTouched = (key: keyof OrderInput) => {
    setTouched((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
    if (!isValid) {
      document.getElementById(Object.keys(allErrors)[0])?.focus();
      return;
    }
    const result = toOrder(values);
    sessionStorage.setItem(storageKey, JSON.stringify(result));
    sessionStorage.removeItem(ticketStorageKey);
    setOrder(result);
  };

  if (order) {
    return (
      <SectionCard eyebrow="Langkah 1 dari 3" title="Periksa data kamu">
        <dl className="grid gap-4 sm:grid-cols-2">
          {[
            ["Nama", order.name],
            ["WhatsApp", `+${order.whatsapp}`],
            ["Email", order.email],
            ["Jumlah Orang", `${order.groupSize} orang`],
            ["Paket", pkg.name],
            ["Tampil di media sosial", order.socialConsent ? "Bersedia" : "Tidak"],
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
          <Link href="/photobooth/payment" className="btn-gold">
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
            placeholder="Nama anda"
            value={values.name}
            invalid={!!nameError}
            onChange={(e) => update("name", e.target.value)}
            onBlur={() => markTouched("name")}
            {...describedBy("name", nameError)}
          />
        </Field>

        <Field id="whatsapp" label="Nomor WhatsApp" required error={whatsappError} hint="Soft copy foto & nomor antrean dikirim ke nomor ini.">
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

        <Field id="groupSize" label="Jumlah Orang" required error={groupSizeError} hint={`Maksimal ${group.max} orang per sesi.`}>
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
          label="Saya bersedia foto ditampilkan di media sosial Arthavera."
          description="Opsional. Kamu tetap mendapat foto meski tidak dicentang."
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
          label={
            <>Saya memahami sesi berlaku pada <strong>{photoboothConfig.event.dateLabel}</strong> dengan sistem antrean dan pembayaran via QRIS.</>
          }
        />

        <Button type="submit" variant="royal" fullWidth disabled={!isValid} className="mt-2 h-13 text-lg">
          Lanjutkan
        </Button>
      </form>
    </SectionCard>
  );
}
