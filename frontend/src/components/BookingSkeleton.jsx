function BookingSkeleton() {
  return (
    <div className="card p-4 space-y-2">
      <div className="flex items-center gap-2">
        <div className="skeleton h-4 w-24 rounded" />
        <div className="skeleton h-4 w-16 rounded" />
      </div>
      <div className="skeleton h-3 w-56 rounded" />
      <div className="skeleton h-3 w-32 rounded" />
    </div>
  );
}

export default BookingSkeleton;