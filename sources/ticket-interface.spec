#[provenance({how: "imported", from: ["tickets-oas#/components/schemas/TicketObject"]})]
struct TicketObject {
    id: Int?,
    subject: String?,
    description: String?,
    status: TicketStatus?,
    requester_id: Int,
    assignee_id: Int?,
    tags: List<String>?,
    custom_fields: Map<String>?,
    created_at: Time?,
}
