import type { User } from '../types/user';

interface Props {
    user: User;
}


export default function Card({user}: Props) {
    return(
      <div className="max-w-xs rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      <h1 className="text-xl font-semibold text-gray-900">{user.name}</h1>
      <p className="text-sm text-gray-500">{user.email}</p>
    </div>
    );
}

