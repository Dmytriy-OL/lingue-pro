import { useUsers } from "@/features/users";
import { Trophy, Shield } from "lucide-react";

function getLeagueInfo(xp: number) {
  if (xp >= 10000) return { name: "Diamond", color: "text-blue-600", bg: "bg-blue-50 border-blue-200" };
  if (xp >= 5000) return { name: "Platinum", color: "text-teal-600", bg: "bg-teal-50 border-teal-200" };
  if (xp >= 2000) return { name: "Gold", color: "text-yellow-600", bg: "bg-yellow-50 border-yellow-200" };
  if (xp >= 500) return { name: "Silver", color: "text-gray-500", bg: "bg-gray-50 border-gray-200" };
  return { name: "Bronze", color: "text-orange-500", bg: "bg-orange-50 border-orange-200" };
}

export function UsersListPage() {
  const { data, isLoading, error } = useUsers({ page: 1, items_per_page: 50 });

  console.log("UsersListPage - data:", data);
  console.log("UsersListPage - isLoading:", isLoading);
  console.log("UsersListPage - error:", error);

  if (isLoading) return <div className="p-6">Loading...</div>;
  if (error) return <div className="p-6">Error loading users: {error.message}</div>;

  const users = data?.data || [];

  console.log("UsersListPage - users:", users);

  if (!users || users.length === 0) {
    return <div className="p-6">No users found</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Leaderboard</h1>
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="min-w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rank</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">League</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">XP</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {users.map((user, index) => (
              <tr key={user.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <span className={`font-bold text-base w-4 text-center ${
                      index === 0 ? 'text-yellow-600' :
                      index === 1 ? 'text-gray-500' :
                      index === 2 ? 'text-orange-600' :
                      'text-gray-500'
                    }`}>
                      {index + 1}
                    </span>
                    {index === 0 && <Trophy className="w-5 h-5 text-yellow-500 fill-yellow-500" />}
                    {index === 1 && <Trophy className="w-5 h-5 text-gray-400 fill-gray-400" />}
                    {index === 2 && <Trophy className="w-5 h-5 text-orange-400 fill-orange-400" />}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <img
                      src={
                        !user.profile_image_url || user.profile_image_url.includes("profileimageurl.com")
                          ? `https://ui-avatars.com/api/?name=${encodeURIComponent((user.name || "U") + " " + (user.surname || ""))}&background=random`
                          : user.profile_image_url
                      }
                      alt={user.name || "User"}
                      className="h-10 w-10 rounded-full object-cover"
                    />
                    <div className="ml-4">
                      <div className="text-sm font-medium text-gray-900">
                        {user.name} {user.surname}
                      </div>
                      <div className="text-sm text-gray-500">{user.email}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  {(() => {
                    const league = getLeagueInfo(user.total_xp);
                    return (
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${league.bg} ${league.color}`}>
                        <Shield className={`w-3.5 h-3.5 mr-1 ${league.color}`} />
                        {league.name}
                      </span>
                    );
                  })()}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span className="text-sm font-semibold text-indigo-600">{user.total_xp} XP</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
