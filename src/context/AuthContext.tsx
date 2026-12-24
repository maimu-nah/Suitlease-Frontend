import { User, UserCredential } from "firebase/auth";
import { createContext } from "react";

export interface AuthContextType{
    user: User | null;
    loading:boolean;
    signIn:(email:string, password:string)=>Promise<UserCredential>;
    logOut:()=>Promise<void>;
    createUser:(email:string, password:string)=>Promise<UserCredential>;
    signInWithGoogle:()=>Promise<UserCredential>;
}

export const AuthContext=createContext<AuthContextType | null>(null);
