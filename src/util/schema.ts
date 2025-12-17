import z from "zod";

export const Message = z.object({
    type: z.string()
});

export const SubscribeMessage = Message.extend({
    event: z.string()
});

export const UnsubscribeMessage = Message.extend({
    event: z.string()
});

export const PublishMessage = Message.extend({
    event: z.string(),
    data: z.array(z.unknown())
});
