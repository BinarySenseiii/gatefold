import type { Channel } from './room';

export type Live = { url: string; key: string };

export async function openChannel({ url, key }: Live, id: string): Promise<Channel> {
  const { createClient } = await import('@supabase/supabase-js');
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const heard = new Map<string, (payload: unknown) => void>();
  let people: (all: unknown[]) => void = () => {};
  let lost: (back: boolean) => void = () => {};
  let left = false;
  let line: ReturnType<typeof client.channel> | null = null;

  return {
    on: (event, listener) => void heard.set(event, listener),
    onPeople: (listener) => void (people = listener),
    onLost: (listener) => void (lost = listener),
    join: (me) =>
      new Promise((resolve, reject) => {
        let before = false;
        const channel = client.channel(`room:${id}`, {
          config: { broadcast: { self: false }, presence: { key: me.key } },
        });
        line = channel;
        for (const [event, listener] of heard)
          channel.on('broadcast', { event }, ({ payload }: { payload: unknown }) =>
            listener(payload),
          );
        channel.on('presence', { event: 'sync' }, () =>
          people(Object.values(channel.presenceState()).flatMap((entries) => entries.slice(-1))),
        );
        channel.subscribe((status) => {
          if (left) return;
          if (status === 'SUBSCRIBED') {
            void channel.track(me);
            if (before) lost(true);
            before = true;
            resolve();
          } else {
            if (before) lost(false);
            reject(new Error(`The room answered ${status}`));
          }
        });
      }),
    send: (event, payload) => void line?.send({ type: 'broadcast', event, payload }),
    leave() {
      left = true;
      if (line) void client.removeChannel(line);
      void client.realtime.disconnect();
    },
  };
}
