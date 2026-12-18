using giro.Auth.Models;
using giro.Sales.Models;
using giro.Stores.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;

namespace giro.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Store> Stores => Set<Store>();
    public DbSet<StoreMember> StoreMembers => Set<StoreMember>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<StoreInvite> StoreInvites => Set<StoreInvite>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Sale> Sales => Set<Sale>();
    public DbSet<SaleItem> SaleItems => Set<SaleItem>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(e =>
        {
            e.HasIndex(u => u.Email).IsUnique();
            e.Property(u => u.Email).HasMaxLength(255);
            e.Property(u => u.Name).HasMaxLength(50);
        });

        modelBuilder.Entity<Store>(e =>
        {
            e.Property(s => s.Name).HasMaxLength(200);
            e.Property(s => s.LowStockThreshold).HasDefaultValue(5);
        });

        modelBuilder.Entity<Role>(e =>
        {
            e.Property(r => r.Name).HasMaxLength(50);

            // StoreId == null means a system role (only Admin). Store roles are unique per store.
            e.HasIndex(r => new { r.StoreId, r.Name }).IsUnique();
            e.HasIndex(r => r.Name).IsUnique().HasFilter("\"StoreId\" IS NULL");

            e.HasOne(r => r.Store).WithMany(s => s.Roles)
                .HasForeignKey(r => r.StoreId).OnDelete(DeleteBehavior.Restrict);

            e.Property(r => r.Permissions)
                .HasConversion(
                    v => string.Join(',', v),
                    v => v.Length == 0
                        ? new List<string>()
                        : v.Split(',', StringSplitOptions.RemoveEmptyEntries).ToList(),
                    new ValueComparer<List<string>>(
                        (a, b) => a!.SequenceEqual(b!),
                        v => v.Aggregate(0, (hash, s) => HashCode.Combine(hash, s.GetHashCode())),
                        v => v.ToList()));

            // The only pre-made role. Everything else is created per store by its Admin.
            e.HasData(new Role { Id = 1, Name = RoleNames.Admin });
        });

        modelBuilder.Entity<StoreMember>(e =>
        {
            e.HasKey(m => new { m.UserId, m.StoreId }); 
            e.HasOne(m => m.User).WithMany(u => u.Memberships)
                .HasForeignKey(m => m.UserId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(m => m.Store).WithMany(s => s.Members)
                .HasForeignKey(m => m.StoreId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(m => m.Role).WithMany(r => r.Memberships)
                .HasForeignKey(m => m.RoleId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<StoreInvite>(e =>
        {
            e.Property(i => i.Email).HasMaxLength(255);
            e.Property(i => i.Status).HasConversion<string>();
            e.HasIndex(i => i.Email);
            // At most one pending invite per email per store.
            e.HasIndex(i => new { i.StoreId, i.Email }).IsUnique().HasFilter("\"Status\" = 'Pending'");
            e.HasOne(i => i.Store).WithMany()
                .HasForeignKey(i => i.StoreId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(i => i.Role).WithMany()
                .HasForeignKey(i => i.RoleId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(i => i.InvitedBy).WithMany()
                .HasForeignKey(i => i.InvitedById).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Product>(e =>
        {
            e.Property(p => p.Name).HasMaxLength(200);
            e.Property(p => p.Price).HasPrecision(18, 2);
            e.ToTable(t => t.HasCheckConstraint("CK_Products_StockQuantity", "\"StockQuantity\" >= 0"));
            e.HasOne(p => p.Store).WithMany(s => s.Products)
                .HasForeignKey(p => p.StoreId).OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<Sale>(e =>
        {
            e.Property(s => s.TotalPrice).HasPrecision(18, 2);
            e.Property(s => s.Adjustment).HasPrecision(18, 2);
            e.Property(s => s.PaymentMethod).HasConversion<string>();
            e.Property(s => s.Status).HasConversion<string>();
            e.HasIndex(s => new { s.StoreId, s.CreatedAt });
            e.HasOne(s => s.User).WithMany(u => u.Sales)
                .HasForeignKey(s => s.UserId).OnDelete(DeleteBehavior.Restrict);
            e.HasOne(s => s.Store).WithMany(st => st.Sales)
                .HasForeignKey(s => s.StoreId).OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<SaleItem>(e =>
        {
            e.Property(i => i.ProductPrice).HasPrecision(18, 2);
            e.HasOne(i => i.Sale).WithMany(s => s.SaleItems)
                .HasForeignKey(i => i.SaleId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(i => i.Product).WithMany(p => p.SaleItems)
                .HasForeignKey(i => i.ProductId).OnDelete(DeleteBehavior.Restrict);
        });
    }
}
