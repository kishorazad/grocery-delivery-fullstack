# Pharmacist verification safety checks

- Registration application can be submitted and reviewed.
- Admin verification is deliberately locked until private proof-of-registration upload, independent council verification and evidence retention are implemented.
- Typed registration details or a free-text reference must never grant the PHARMACIST role.
- Keep pharmacist workspace disabled until the verification process is enabled.
- Prescription file upload must use a private object store with per-user/per-order authorization, malware scanning, file-signature validation and audit logs; do not use the public product-image uploader.
- Do not deploy or migrate production as part of this checklist.
