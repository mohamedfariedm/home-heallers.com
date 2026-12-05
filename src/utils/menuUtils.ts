// utils/menuUtils.ts
interface MenuItem {
  name: string;
  href?: string;
  icon?: JSX.Element;
  permissions?: string;
  nameAr?: string;
  dropdownItems?: MenuItem[];
}

export function filterMenuItemsByPermissions(
  menuItems: MenuItem[],
  userPermissions: string[]
): MenuItem[] {
    console.log('User Permissions:', userPermissions);
    console.log('Menu Items:', menuItems);
    
  return menuItems.filter((item) => {
    // Include labels (no href or permissions)
    if (!item.href && !item.permissions) {
      return true;
    }

    // Include items without permissions or with 'all_brands'
    if (!item.permissions || item.permissions === 'clients') {
      return true;
    }

    // "a+b" means the user needs ALL of the listed permissions
    if (item.permissions.includes('+')) {
      return item.permissions.split('+').every((p) => userPermissions.includes(p.trim()));
    }

    // Include items where the user has the required permission
    if (item.permissions.includes(',')) {
      return item.permissions.split(',').some((p) => userPermissions.includes(p.trim()));
    }
    return userPermissions.includes(item.permissions);
  });
}