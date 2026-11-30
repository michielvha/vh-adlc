import { dlopen } from "bun:ffi";
import { readFileSync } from "node:fs";

// Use the NSS library of the selected Playwright build to populate only the
// disposable profile. Firefox's ordinary TLS certificate verification stays on.
// https://github.com/mozilla/nss/blob/master/cmd/certutil/certutil.c
const [library, profile, issuer] = Bun.argv.slice(2);
const { symbols } = dlopen(library, {
  NSS_InitReadWrite: { args: ["ptr"], returns: "i32" },
  NSS_Shutdown: { args: [], returns: "i32" },
  PORT_GetError: { args: [], returns: "i32" },
  PK11_GetInternalKeySlot: { args: [], returns: "ptr" },
  PK11_NeedUserInit: { args: ["ptr"], returns: "i32" },
  PK11_InitPin: { args: ["ptr", "ptr", "ptr"], returns: "i32" },
  PK11_FreeSlot: { args: ["ptr"], returns: "void" },
  PK11_ImportCert: { args: ["ptr", "ptr", "u64", "ptr", "i32"], returns: "i32" },
  CERT_DecodeCertFromPackage: { args: ["ptr", "i32"], returns: "ptr" },
  CERT_DecodeTrustString: { args: ["ptr", "ptr"], returns: "i32" },
  CERT_GetDefaultCertDB: { args: [], returns: "ptr" },
  CERT_ChangeCertTrust: { args: ["ptr", "ptr", "ptr"], returns: "i32" },
  CERT_DestroyCertificate: { args: ["ptr"], returns: "void" },
});
const c = (text) => Buffer.from(text + "\0");
function check(status, operation) {
  if (status !== 0) throw new Error(`Fixture NSS ${operation} failed (${symbols.PORT_GetError()})`);
}
check(symbols.NSS_InitReadWrite(c("sql:" + profile)), "initialization");
try {
  const slot = symbols.PK11_GetInternalKeySlot();
  if (!slot) throw new Error("Missing fixture NSS slot");
  try {
    if (symbols.PK11_NeedUserInit(slot)) check(symbols.PK11_InitPin(slot, null, c("")), "PIN initialization");
    const pem = readFileSync(issuer);
    const cert = symbols.CERT_DecodeCertFromPackage(pem, pem.length);
    if (!cert) throw new Error("Could not decode the fixture issuer");
    try {
      const flags = new Uint32Array(3);
      check(symbols.CERT_DecodeTrustString(flags, c("C,,")), "TLS-only trust");
      check(symbols.PK11_ImportCert(slot, cert, 0n, c("Workstream fixture issuer"), 0), "import");
      check(symbols.CERT_ChangeCertTrust(symbols.CERT_GetDefaultCertDB(), cert, flags), "setting trust");
    } finally { symbols.CERT_DestroyCertificate(cert); }
  } finally { symbols.PK11_FreeSlot(slot); }
} finally { check(symbols.NSS_Shutdown(), "shutdown"); }
