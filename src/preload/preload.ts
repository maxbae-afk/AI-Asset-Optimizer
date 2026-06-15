// Dynamic Preload bridge for Electron renderer simulator
// This maps Native IPC channels with Web backend endpoints seamlessly

if (typeof window !== 'undefined') {
  (window as any).ipcRenderer = {
    invoke: async (channel: string, args?: any): Promise<any> => {
      try {
        const response = await fetch(`/ipc/${channel}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(args || {}),
        });

        if (!response.ok) {
          const errData = await response.json();
          throw new Error(errData.error || `IPC channel error in ${channel}`);
        }

        const data = await response.json();
        return data; // returns payload
      } catch (e) {
        console.error(`[Preload Bridge Exception] channel: ${channel}`, e);
        throw e;
      }
    }
  };
}
