"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { photoboothConfig, formatIDR } from "@/config/photobooth";
import { toOrder, validateOrder, type Order, type OrderErrors, type OrderInput } from "@/lib/photobooth/order";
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
  const [errors, setErrors] = useState<OrderErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const { group, package: pkg, storageKey } = photoboothConfig;

  const update = <K extends keyof OrderInput>(key: K, value: OrderInput[K]) => {
    const next = { ...values, [key]: value };
    setValues(next);
    if (submitted) setErrors(validateOrder(next)); // live re-validate after first attempt
  };

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
    const found = validateOrder(values);
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(Object.keys(found)[0])?.focus();
      return;
    }
    const result = toOrder(values);
    sessionStorage.setItem(storageKey, JSON.stringify(result));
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
            <div key={label} className="rounded-sm bg-crimson-700 p-4">
              <dt className="text-sm text-parchment-200">{label}</dt>
              <dd className="break-words font-label text-lg text-parchment-50">{value}</dd>
            </div>
          ))}
        </dl>
        <hr className="my-6 border-parchment-300/40" />
        <div className="flex items-baseline justify-between">
          <span className="font-label text-lg">Total</span>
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

  return (
    <SectionCard eyebrow="Langkah 1 dari 3" title="Data pemesan">
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
        <Field id="name" label="Nama Lengkap" required error={errors.name}>
          <TextInput
            id="name"
            name="name"
            autoComplete="name"
            placeholder="Nama anda"
            value={values.name}
            invalid={!!errors.name}
            onChange={(e) => update("name", e.target.value)}
            {...describedBy("name", errors.name)}
          />
        </Field>

        <Field id="whatsapp" label="Nomor WhatsApp" required error={errors.whatsapp} hint="Soft copy foto & nomor antrean dikirim ke nomor ini.">
          <TextInput
            id="whatsapp"
            name="whatsapp"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0812 3456 7890"
            value={values.whatsapp}
            invalid={!!errors.whatsapp}
            onChange={(e) => update("whatsapp", e.target.value)}
            {...describedBy("whatsapp", errors.whatsapp, true)}
          />
        </Field>

        <Field id="email" label="Email" required error={errors.email}>
          <TextInput
            id="email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="nama@email.com"
            value={values.email}
            invalid={!!errors.email}
            onChange={(e) => update("email", e.target.value)}
            {...describedBy("email", errors.email)}
          />
        </Field>

        <Field id="groupSize" label="Jumlah Orang" required error={errors.groupSize} hint={`Maksimal ${group.max} orang per sesi.`}>
          <NumberStepper
            id="groupSize"
            value={values.groupSize}
            min={group.min}
            max={group.max}
            unit="orang"
            invalid={!!errors.groupSize}
            onChange={(v) => update("groupSize", v)}
            aria-describedby={errors.groupSize ? "groupSize-error" : "groupSize-hint"}
          />
        </Field>

        <hr className="border-parchment-300/40" />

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
          onChange={(e) => update("agreeTerms", e.target.checked)}
          error={errors.agreeTerms}
          label={
            <>Saya memahami sesi berlaku pada <strong>{photoboothConfig.event.dateLabel}</strong> dengan sistem antrean dan pembayaran via QRIS.</>
          }
        />

        <Button type="submit" variant="gold" fullWidth className="mt-2 h-13 text-lg">
          Lanjutkan
        </Button>
      </form>
    </SectionCard>
  );
}
