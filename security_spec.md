# Security Specification

## Data Invariants
1. Sub-resources (items, categories, staff, orders, offers) MUST belong to a restaurant.
2. Access to sub-resources is governed by ownership of the parent restaurant document.
3. Public users can browse menu items and categories of any active restaurant.
4. Only the restaurant owner can manage (write) or view sensitive data like staff and detailed order info (though orders might need some public write access for customers).

## Use Cases & Permissions Matrix

| Entity | Public Get | Public List | Owner Write | Owner Read |
|--------|------------|-------------|-------------|------------|
| Restaurant | Yes | No (Search only) | Yes | Yes |
| Items | Yes | Yes (Filtered) | Yes | Yes |
| Categories | Yes | Yes (Filtered) | Yes | Yes |
| Staff | No | No | Yes | Yes |
| Orders | No* | No* | Yes | Yes |

*Customers can create orders but only view their own (if implemented, otherwise mostly owner-facing).

## The Dirty Dozen (Test Payloads)

1. **Identity Spoofing**: Attempt to create a restaurant with `ownerId` of another user.
2. **Access Escalation**: Attempt to read `staff` collection of another restaurant.
3. **Ghost Field**: Attempt to add `isAdmin: true` to a staff member.
4. **Relationship Poisoning**: Create an `item` with a `restaurantId` that doesn't exist.
5. **Orphaned Write**: Create a `category` with a non-existent `restaurantId`.
6. **State Shortcut**: Update an `order` status from `pending` to `delivered` by a non-owner.
7. **Size Attack**: Post a 500KB string to the restaurant `name` field.
8. **ID Poisoning**: Use a 2KB string as a `staffId` document ID.
9. **PII Leak**: authenticated user trying to `list` the `users` collection.
10. **Shadow Update**: Owner trying to change the `ownerId` of their restaurant.
11. **Total Read**: Logged in user trying to `get` every restaurant in a collection group.
12. **Public PII**: Attempting to read `/restaurants/{id}/staff` without authentication.
