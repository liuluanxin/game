import type { RoomDoc } from './types';

export type RoomWatcher = {
  close: () => void;
};

/**
 * 监听房间文档变化。secrets 仅在 finished 后会出现在文档中。
 */
export function watchRoom(
  roomId: string,
  onChange: (room: RoomDoc) => void,
  onError?: (err: Error) => void,
): RoomWatcher {
  const watcher = wx.cloud
    .database()
    .collection('rooms')
    .doc(roomId)
    .watch({
      onChange(snapshot) {
        const docs = snapshot.docs as RoomDoc[];
        if (docs && docs[0]) {
          onChange(docs[0]);
        }
      },
      onError(err) {
        console.error('room watch error', err);
        onError?.(err instanceof Error ? err : new Error(String(err)));
      },
    });

  return {
    close() {
      try {
        watcher.close();
      } catch (e) {
        // ignore
      }
    },
  };
}

export function sanitizeRoomForClient(room: RoomDoc): RoomDoc {
  if (room.status === 'finished') return room;
  const clone = { ...room };
  delete clone.secrets;
  return clone;
}
