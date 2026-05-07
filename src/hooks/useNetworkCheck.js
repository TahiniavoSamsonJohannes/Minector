import { useState, useEffect } from "react";
import NetInfo from "@react-native-community/netinfo";

export const useNetworkCheck = () => {
  const [isConnected, setIsConnected] = useState(null); // null = en cours de vérification

  useEffect(() => {
    // Vérification initiale
    NetInfo.fetch().then((state) => {
      setIsConnected(state.isConnected);
    });

    // Écoute les changements de connectivité
    const unsubscribe = NetInfo.addEventListener((state) => {
      setIsConnected(null); // reset → loading
      setTimeout(() => {
        setIsConnected(state.isConnected);
      }, 2000);
    });

    return () => unsubscribe();
  }, []);

  const retry = async () => {
    setIsConnected(null); // reset → loading
    setTimeout(async () => {
      const state = await NetInfo.fetch();
      setIsConnected(state.isConnected);
    }, 2000);
  };

  return { isConnected, retry };
};
