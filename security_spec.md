# SaaS Security Specification & Threat Model (`security_spec.md`)

## 1. Data Invariants
1. **User Isolation**: A `users/{userId}` document can only be read, created, or updated by the verified user matching `userId`, or an authorized platform Admin (`chris@inthewindav.com`).
2. **Organization Ownership & Membership**: An `organizations/{orgId}` document cannot exist without a verified `ownerId == request.auth.uid` on creation. Read and write access to child projects and snapshots requires active membership in `organizations/{orgId}/members/{request.auth.uid}` (Master Gate).
3. **No Self-Assigned Roles**: Non-owners cannot create or promote their own `organizations/{orgId}/members/{uid}` role unless accepting a verified pending invite matching their `request.auth.token.email` (`email_verified == true`) and exact invited `role`.
4. **Terminal Invite & Proposal Locking**: Once an `invites/{inviteId}` status becomes `accepted` or `revoked`, non-admin updates are rejected. Once a `sharedProposals/{shareId}` reaches `approved`, external client edits are locked.
5. **Strict Server Timestamps & Immutable Keys**: `createdAt`, `ownerId`, `orgId`, and `uid` remain immutable on update. All `createdAt` and `updatedAt` fields must equal `request.time`.
6. **No Public Enumeration of Shared Proposals or Orgs**: `sharedProposals` strictly disables `allow list` (`if false`). `organizations` `allow list` enforces `resource.data.ownerId == request.auth.uid`.

## 2. Adversarial Payloads ("Dirty Dozen") Tested Against Rules
1. Unauthenticated read/write to `/users/u1` -> `PERMISSION_DENIED`
2. Authenticated user reading another user's `/users/u2` PII -> `PERMISSION_DENIED`
3. User creating `/organizations/org1` with `ownerId` spoofed to another UID -> `PERMISSION_DENIED`
4. Shadow field injection (`isSuperAdmin: true`) on `/users/u1` or `/organizations/org1` -> `PERMISSION_DENIED`
5. Self-promotion of `/organizations/org1/members/u2` role from `viewer` to `owner` -> `PERMISSION_DENIED`
6. Unverified email account (`email_verified: false`) writing to any collection -> `PERMISSION_DENIED`
7. Oversized string (>200 chars) in `project.name` or malformed ID (`../admin`) -> `PERMISSION_DENIED`
8. Spoofed client timestamp (`createdAt: "2020-01-01T00:00:00Z"`) instead of `request.time` -> `PERMISSION_DENIED`
9. List query scraping `/sharedProposals` (`allow list`) -> `PERMISSION_DENIED`
10. Cross-tenant write to `/organizations/orgA/projects/proj1` by non-member user -> `PERMISSION_DENIED`
11. Viewer role member attempting to create/edit/delete a project -> `PERMISSION_DENIED`
12. External user attempting to mutate `clientPricing` or `proposal` body on `/sharedProposals/{shareId}` -> `PERMISSION_DENIED`
