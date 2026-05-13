import AsyncStorage from '@react-native-async-storage/async-storage';

export const storage = {
  getToken: async () => AsyncStorage.getItem('siswa_access_token'),
  setToken: async (token: string) => AsyncStorage.setItem('siswa_access_token', token),
  removeToken: async () => AsyncStorage.removeItem('siswa_access_token'),
  
  getUser: async () => {
    const user = await AsyncStorage.getItem('siswa_user');
    return user ? JSON.parse(user) : null;
  },
  setUser: async (user: any) => AsyncStorage.setItem('siswa_user', JSON.stringify(user)),
  removeUser: async () => AsyncStorage.removeItem('siswa_user'),
  
  getRefreshToken: async () => AsyncStorage.getItem('siswa_refresh_token'),
  setRefreshToken: async (token: string) => AsyncStorage.setItem('siswa_refresh_token', token),
  
  clear: async () => {
    await AsyncStorage.multiRemove(['siswa_access_token', 'siswa_refresh_token', 'siswa_user']);
  },
};
