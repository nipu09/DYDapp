import Sidebar from "../components/ui/Sidebar";
import HabitList from "../components/habitPage/HabitList";

const MyHabitPage = () => {
  return (
    <div className="min-h-screen bg-ink">
      <Sidebar />

      <main className="min-h-screen min-w-0 px-4 pb-8 pt-24 sm:px-6 lg:ml-[260px] lg:p-8">
        <div className="mx-auto w-full max-w-5xl">
          <HabitList />
        </div>
      </main>
    </div>
  );
};

export default MyHabitPage;
