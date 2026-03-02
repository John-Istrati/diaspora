export default function AuthErrorPage() {
  return (
    <div className="mx-auto max-w-xl rounded-xl border border-red-200 bg-red-50 p-6">
      <h1 className="text-xl font-semibold text-red-700">Autentificarea nu a reușit</h1>
      <p className="mt-2 text-sm text-red-700">Link-ul de confirmare este invalid sau expirat.</p>
    </div>
  );
}
