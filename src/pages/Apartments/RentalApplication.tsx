import { useState } from "react";

const field =
  "mt-1.5 block w-full rounded-xl border border-brand-line bg-white px-3 py-2.5 text-sm font-normal focus:outline-brand-orange";
const button =
  "flex-1 rounded-xl bg-brand-navy p-3 text-sm font-semibold text-white disabled:opacity-50";
const labels = [
  "Applicant details",
  "Household & income",
  "Documents & consent",
];
const uploads = {
  identity: "National ID or passport",
  income: "Proof of income",
  student: "Student ID",
  reference: "Rental reference",
  employment: "Employment letter",
};
function encode(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}
const groups = [
  [
    ["fullName", "Full legal name"],
    ["phone", "Phone", "tel"],
    ["address", "Current address"],
    ["start", "First day of tenancy", "date"],
    ["months", "Billing months (1-36)", "number"],
    ["occupants", "Occupants (1-20)", "number"],
  ],
  [
    ["occupation", "Occupation"],
    ["employer", "Employer or income source"],
    ["income", "Monthly income (USD)", "number"],
    ["emergencyName", "Emergency contact"],
    ["relationship", "Relationship"],
    ["emergencyPhone", "Emergency phone", "tel"],
  ],
];

export default function RentalApplication({
  email,
  busy,
  error,
  submit,
  cancel,
}: {
  email: string;
  busy: boolean;
  error: string;
  submit: (data: Record<string, unknown>) => void;
  cancel: () => void;
}) {
  const [files, setFiles] = useState<Record<string, File>>({});
  const [reading, setReading] = useState(false);
  const [issue, setIssue] = useState("");
  const [step, setStep] = useState(0);
  const [values, save] = useState<Record<string, string>>({});
  return (
    <form
      className="mt-4 space-y-4 text-brand-navy"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = {
          ...values,
          ...Object.fromEntries(new FormData(e.currentTarget)),
        } as Record<string, string>;
        save(data);
        if (step < 2) {
          setStep(step + 1);
          return;
        }
        if (!files.identity || !files.income)
          return setIssue("Attach both required documents.");
        setReading(true);
        setIssue("");
        try {
          const documents = Object.fromEntries(
            await Promise.all(
              Object.entries(files).map(async ([key, file]) => [
                key,
                await encode(file),
              ]),
            ),
          );

          submit({
            ...data,
            months: Number(data.months),
            occupants: Number(data.occupants),
            income: Number(data.income),
            documents,
            consent: true,
          });
        } catch {
          setIssue("Could not read your files. Please select them again.");
        } finally {
          setReading(false);
        }
      }}
    >
      <div className="flex gap-1">
        {labels.map((l, i) => (
          <span
            key={l}
            className={
              "h-1 flex-1 rounded-full " +
              (i <= step ? "bg-brand-orange" : "bg-brand-line")
            }
          />
        ))}
      </div>
      <div>
        <p className="text-xs font-medium text-brand-rust">
          Step {step + 1} of 3
        </p>
        <h3 className="font-heading text-xl font-semibold">{labels[step]}</h3>
        <p className="text-sm text-brand-muted break-all">{email}</p>
      </div>
      <p className="rounded-xl bg-brand-peach p-3 text-xs leading-5">
        Demo application. Use fictional information only. Do not enter real
        identity numbers or bank details.
      </p>
      <div key={step} className="space-y-3">
        {groups[step]?.map(([key, label, type = "text"]) => (
          <label key={key} className="block text-sm font-medium">
            {label}
            <input
              name={key}
              type={type}
              required
              defaultValue={values[key]}
              min={
                type === "date"
                  ? new Date().toISOString().slice(0, 10)
                  : key === "income"
                    ? 0
                    : 1
              }
              max={key === "months" ? 36 : key === "occupants" ? 20 : undefined}
              step={key === "income" ? 0.01 : undefined}
              maxLength={200}
              minLength={key === "fullName" ? 2 : 1}
              pattern={type === "tel" ? "[+0-9 ]{7,24}" : undefined}
              className={field}
            />
          </label>
        ))}
        {step === 2 && (
          <>
            <p className="text-sm">
              {values.fullName} &middot; {values.occupants} occupants
              <br />
              {values.start} &middot; {values.months} calendar billing months
            </p>
            <p className="text-sm text-brand-muted">
              PDF, JPG or PNG up to 500 KB each. You and the assigned owner can
              access these files during review for up to 30 days.
            </p>
            {Object.entries(uploads).map(([key, label]) => {
              const required = key === "identity" || key === "income";
              return (
                <label key={key} className="block text-sm font-medium">
                  {label}
                  {required ? "" : " (optional)"}
                  <input
                    type="file"
                    accept="application/pdf,image/jpeg,image/png"
                    className={field}
                    required={required && !files[key]}
                    disabled={reading || busy}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      const next = { ...files };
                      delete next[key];
                      setIssue("");
                      if (file) {
                        if (
                          file.size > 512000 ||
                          !file.size ||
                          ![
                            "image/jpeg",
                            "image/png",
                            "application/pdf",
                          ].includes(file.type)
                        ) {
                          setIssue("Choose a PDF, JPG or PNG up to 500 KB.");
                          e.target.value = "";
                        } else next[key] = file;
                      }
                      setFiles(next);
                    }}
                  />
                  {files[key] && (
                    <span className="block text-xs break-all">
                      {files[key].name}
                    </span>
                  )}
                </label>
              );
            })}
            <label className="flex items-start gap-2 text-sm">
              <input className="mt-1" required type="checkbox" />I consent to
              sharing this application and attached documents with the property
              owner for review.
            </label>
          </>
        )}
      </div>
      {issue && <p role="alert">{issue}</p>}
      {error && (
        <p role="alert" className="text-sm text-brand-rust">
          {error}
        </p>
      )}
      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={busy || reading}
          className="text-sm font-semibold"
          onClick={(e) => {
            if (!step) return cancel();
            save({
              ...values,
              ...Object.fromEntries(new FormData(e.currentTarget.form!)),
            } as Record<string, string>);
            setStep(step - 1);
          }}
        >
          {step ? "Back" : "Cancel"}
        </button>
        <button type="submit" disabled={busy || reading} className={button}>
          {busy
            ? "Submitting..."
            : step === 2
              ? "Submit application"
              : "Continue"}
        </button>
      </div>
    </form>
  );
}
