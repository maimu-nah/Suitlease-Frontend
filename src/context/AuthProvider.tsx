import { useEffect, useState } from 'react';
import { AuthContext } from './AuthContext';
import { auth, requireAuth } from '../Firebase/firebase.config';
import { createUserWithEmailAndPassword, GoogleAuthProvider, onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup, signOut, User } from 'firebase/auth';

const googleProvider = new GoogleAuthProvider();

const AuthProvider = ({ children } : {children:React.ReactNode}) => {

    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(Boolean(auth));

    const signIn = (email:string, password:string) => {
        return signInWithEmailAndPassword(requireAuth(), email, password)
    }

    const logOut = () => {
        return signOut(requireAuth())
    }

    const createUser = (email:string, password:string) => {
        return createUserWithEmailAndPassword(requireAuth(), email, password);
    };

    const signInWithGoogle = () => {
        return signInWithPopup(requireAuth(), googleProvider)
    }

    useEffect(() => {
        if (!auth) return;
        const unSubscribe = onAuthStateChanged(auth, currentUser => {
            setUser(currentUser);
            setLoading(false)
        })
        return () => {
            unSubscribe();
        }
    }, [])

    const authInfo = {
        user,
        loading,
        signIn,
        logOut,
        signInWithGoogle,
        createUser,
    }


    return (
        <AuthContext.Provider value={authInfo}>
            {children}
        </AuthContext.Provider>
    );
};

export default AuthProvider;