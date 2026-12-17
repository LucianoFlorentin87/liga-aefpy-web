"use server";
import {after} from "next/server";
import {notifyPlayers} from "./push";
import { prisma } from "@/lib/db";
import { audience, platforms, viewer } from "./data";

export async function pulse() {
  const { id } = await viewer();
  if (!id) return;
  await prisma.gamer.updateMany({
    where: {
      id,
      suspended: false,
      platforms: { hasSome: platforms },
      OR: [
        { lastSeen: null },
        { lastSeen: { lt: new Date(Date.now() - 40000) } },
      ],
    },
    data: { lastSeen: new Date() },
  });
}

export async function acknowledge(keys: string[]) {
  const { id } = await viewer();
  if (
    !id ||
    !Array.isArray(keys) ||
    keys.length > 400 ||
    keys.some((k) => typeof k !== "string" || k.length > 180)
  )
    return;
  const me = await prisma.gamer.findUnique({
    where: { id },
    select: { seenAlerts: true },
  });
  if (me)
    await prisma.gamer.update({
      where: { id },
      data: {
        seenAlerts: [...new Set([...me.seenAlerts, ...keys])].slice(-600),
      },
    });
}

export async function conversation(meetupId: string, text?: string) {
  const { id, visible } = await audience();
  if (
    !id ||
    typeof meetupId !== "string" ||
    (text !== undefined &&
      (typeof text !== "string" || !text.trim() || text.length > 500))
  )
    return null;
  const response=await prisma.$transaction(
    async (tx) => {
      const match = await tx.meetup.findFirst({
        where: {
          id: meetupId,
          cancelled: false,
          tournament: false,
          platform: { in: platforms },
          ends: { gt: new Date() },
          entries: { some: { gamerId: id }, every: { gamer: visible } },
        },
        select: { roomCode:true,roomCreatorId:true,entries: { select: { gamerId: true,ready:true } } },
      });
      if (!match || match.entries.length !== 2) return null;
      if (text) {
        const recent = await tx.gameMessage.count({
          where: {
            meetupId,
            senderId: id,
            sentAt: { gt: new Date(Date.now() - 60000) },
          },
        });
        if (recent >= 20) return { limited: true, items: [],room:null,other:"" };
        await tx.gameMessage.create({
          data: { meetupId, senderId: id, body: text.trim() },
        });
      }
      const rows = await tx.gameMessage.findMany({
        where: { meetupId },
        orderBy: { sentAt: "desc" },
        take: 60,
        select: {
          id: true,
          senderId: true,
          body: true,
          sentAt: true,
          sender: { select: { alias: true } },
        },
      });
      return {
        limited: false,
        other:match.entries.find(a=>a.gamerId!==id)!.gamerId,
        room:{code:match.roomCode,canShare:!match.roomCreatorId||match.roomCreatorId===id,ready:!!match.entries.find(a=>a.gamerId===id)?.ready,rivalReady:!!match.entries.find(a=>a.gamerId!==id)?.ready},
        items: rows
          .reverse()
          .map((m) => ({
            id: m.id,
            mine: m.senderId === id,
            alias: m.sender.alias,
            body: m.body,
            time: m.sentAt.toLocaleTimeString("es-PY", {
              hour: "2-digit",
              minute: "2-digit",
              timeZone: "America/Asuncion",
            }),
          })),
      };
    },
    { isolationLevel: "Serializable" },
  );
  if(!response)return null;
  if(text&&!response.limited)after(()=>notifyPlayers([response.other],"Nuevo mensaje en tu sala privada.","perfil",id));
  return {limited:response.limited,items:response.items,room:response.room};
}
