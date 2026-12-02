import {createContext,useContext,useEffect,useMemo,useState} from "react";
import {apiRequest,getCsrfToken} from "../services/api";
const AuthContext=createContext(null);
export function AuthProvider({children}){const[user,setUser]=useState(null);const[loading,setLoading]=useState(true);
async function refreshUser(){try{await getCsrfToken();const u=await apiRequest("/auth/me");setUser(u);return u;}catch{setUser(null);return null;}finally{setLoading(false);}}
useEffect(()=>{refreshUser();},[]);
async function login(email,password){const u=await apiRequest("/auth/login",{method:"POST",body:JSON.stringify({email,password})});setUser(u);return u;}
async function register(full_name,email,password){const u=await apiRequest("/auth/register",{method:"POST",body:JSON.stringify({full_name,email,password})});setUser(u);return u;}
async function logout(){try{await apiRequest("/auth/logout",{method:"POST",body:"{}"});}finally{setUser(null);}}
const value=useMemo(()=>({user,loading,login,register,logout,refreshUser}),[user,loading]);return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;}
export function useAuth(){const c=useContext(AuthContext);if(!c)throw new Error("useAuth must be used inside AuthProvider.");return c;}
